from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from werkzeug.security import generate_password_hash, check_password_hash
from database import init_db, get_db_connection, get_cities, get_areas_for_city
import os
from datetime import datetime
import re

app = Flask(__name__)
app.secret_key = os.getenv('SECRET_KEY', os.urandom(24).hex())

try:
    init_db()
except Exception as e:
    print(f"Database initialization error: {e}")
    raise

ADMIN_PASSWORD_HASH = generate_password_hash(os.getenv('ADMIN_PASSWORD', 'zcannon'))

def validate_phone(phone):
    pattern = r'^01\d{9}$'
    return bool(re.match(pattern, phone))

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/cities', methods=['GET'])
def api_cities():
    return jsonify(get_cities())

@app.route('/api/areas/<city>', methods=['GET'])
def api_areas(city):
    return jsonify(get_areas_for_city(city))

@app.route('/api/submit', methods=['POST'])
def submit_form():
    data = request.json
    
    if not data:
        return jsonify({'success': False, 'message': 'البيانات مفقودة'}), 400
    
    name = data.get('name', '').strip()
    phone = data.get('phone', '').strip()
    city = data.get('city', '').strip()
    area = data.get('area', '').strip()
    issues = data.get('issues', '').strip()
    wants_to_participate = data.get('wants_to_participate', False)
    
    if not all([name, phone, city, area, issues]):
        return jsonify({'success': False, 'message': 'جميع الحقول مطلوبة'}), 400
    
    if not validate_phone(phone):
        return jsonify({'success': False, 'message': 'رقم الهاتف يجب أن يبدأ بـ 01 ويتكون من 11 رقم'}), 400
    
    conn = get_db_connection()
    cur = conn.cursor()
    
    cur.execute('''
        INSERT INTO submissions (name, phone, city, area, issues, wants_to_participate)
        VALUES (%s, %s, %s, %s, %s, %s)
        RETURNING id
    ''', (name, phone, city, area, issues, wants_to_participate))
    
    result = cur.fetchone()
    submission_id = result[0] if result else None
    conn.commit()
    cur.close()
    conn.close()
    
    if not submission_id:
        return jsonify({'success': False, 'message': 'فشل في حفظ البيانات'}), 500
    
    return jsonify({'success': True, 'submission_id': submission_id})

@app.route('/api/submit_survey', methods=['POST'])
def submit_survey():
    data = request.json
    
    if not data:
        return jsonify({'success': False, 'message': 'البيانات مفقودة'}), 400
    
    submission_id = data.get('submission_id')
    support_level = data.get('support_level', '').strip()
    has_suggestions = data.get('has_suggestions', False)
    suggestions = data.get('suggestions', '').strip()
    
    if not submission_id:
        return jsonify({'success': False, 'message': 'معرف التسليم مطلوب'}), 400
    
    conn = get_db_connection()
    cur = conn.cursor()
    
    cur.execute('''
        INSERT INTO additional_survey (submission_id, support_level, has_suggestions, suggestions)
        VALUES (%s, %s, %s, %s)
    ''', (submission_id, support_level, has_suggestions, suggestions))
    
    conn.commit()
    cur.close()
    conn.close()
    
    return jsonify({'success': True})

@app.route('/dashboard')
def dashboard():
    if not session.get('authenticated'):
        return redirect(url_for('login'))
    
    conn = get_db_connection()
    cur = conn.cursor()
    
    cur.execute('SELECT value FROM settings WHERE key = %s', ('facebook_url',))
    facebook = cur.fetchone()
    facebook_url = facebook[0] if facebook else ''
    
    cur.execute('SELECT value FROM settings WHERE key = %s', ('whatsapp_number',))
    whatsapp = cur.fetchone()
    whatsapp_number = whatsapp[0] if whatsapp else ''
    
    cur.close()
    conn.close()
    
    return render_template('dashboard.html', 
                         facebook_url=facebook_url,
                         whatsapp_number=whatsapp_number)

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        password = request.form.get('password')
        if password and check_password_hash(ADMIN_PASSWORD_HASH, password):
            session['authenticated'] = True
            return redirect(url_for('dashboard'))
        return render_template('login.html', error='كلمة السر غير صحيحة')
    return render_template('login.html')

@app.route('/logout')
def logout():
    session.pop('authenticated', None)
    return redirect(url_for('index'))

@app.route('/api/dashboard/submissions', methods=['GET'])
def get_submissions():
    if not session.get('authenticated'):
        return jsonify({'success': False, 'message': 'غير مصرح'}), 401
    
    search = request.args.get('search', '')
    city_filter = request.args.get('city', '')
    
    conn = get_db_connection()
    cur = conn.cursor()
    
    query = 'SELECT * FROM submissions WHERE 1=1'
    params = []
    
    if search:
        query += ' AND (name ILIKE %s OR phone ILIKE %s OR issues ILIKE %s)'
        search_pattern = f'%{search}%'
        params.extend([search_pattern, search_pattern, search_pattern])
    
    if city_filter:
        query += ' AND city = %s'
        params.append(city_filter)
    
    query += ' ORDER BY created_at DESC'
    
    cur.execute(query, params)
    submissions = cur.fetchall()
    
    result = []
    for row in submissions:
        result.append({
            'id': row[0],
            'name': row[1],
            'phone': row[2],
            'city': row[3],
            'area': row[4],
            'issues': row[5],
            'wants_to_participate': row[6],
            'created_at': row[7].strftime('%Y-%m-%d %H:%M:%S') if row[7] else ''
        })
    
    cur.close()
    conn.close()
    
    return jsonify({'success': True, 'data': result})

@app.route('/api/dashboard/surveys', methods=['GET'])
def get_surveys():
    if not session.get('authenticated'):
        return jsonify({'success': False, 'message': 'غير مصرح'}), 401
    
    conn = get_db_connection()
    cur = conn.cursor()
    
    cur.execute('''
        SELECT s.*, sub.name, sub.phone 
        FROM additional_survey s
        JOIN submissions sub ON s.submission_id = sub.id
        ORDER BY s.created_at DESC
    ''')
    surveys = cur.fetchall()
    
    result = []
    for row in surveys:
        result.append({
            'id': row[0],
            'submission_id': row[1],
            'support_level': row[2],
            'has_suggestions': row[3],
            'suggestions': row[4],
            'created_at': row[5].strftime('%Y-%m-%d %H:%M:%S') if row[5] else '',
            'name': row[6],
            'phone': row[7]
        })
    
    cur.close()
    conn.close()
    
    return jsonify({'success': True, 'data': result})

@app.route('/api/settings', methods=['GET', 'POST'])
def settings():
    if not session.get('authenticated'):
        return jsonify({'success': False, 'message': 'غير مصرح'}), 401
    
    conn = get_db_connection()
    cur = conn.cursor()
    
    if request.method == 'POST':
        data = request.json
        
        if not data:
            return jsonify({'success': False, 'message': 'البيانات مفقودة'}), 400
        
        facebook_url = data.get('facebook_url', '')
        whatsapp_number = data.get('whatsapp_number', '')
        
        cur.execute('''
            UPDATE settings SET value = %s, updated_at = CURRENT_TIMESTAMP
            WHERE key = 'facebook_url'
        ''', (facebook_url,))
        
        cur.execute('''
            UPDATE settings SET value = %s, updated_at = CURRENT_TIMESTAMP
            WHERE key = 'whatsapp_number'
        ''', (whatsapp_number,))
        
        conn.commit()
        cur.close()
        conn.close()
        
        return jsonify({'success': True})
    
    cur.execute('SELECT key, value FROM settings')
    settings_data = {}
    for row in cur.fetchall():
        settings_data[row[0]] = row[1]
    
    cur.close()
    conn.close()
    
    return jsonify({'success': True, 'data': settings_data})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
