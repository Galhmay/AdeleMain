import psycopg2
from psycopg2.extras import RealDictCursor
import os
from datetime import datetime

def get_db_connection():
    try:
        conn = psycopg2.connect(os.getenv('DATABASE_URL'))
        return conn
    except Exception as e:
        print(f"Database connection error: {e}")
        raise

def init_db():
    conn = get_db_connection()
    cur = conn.cursor()
    
    cur.execute('''
        CREATE TABLE IF NOT EXISTS submissions (
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            phone VARCHAR(11) NOT NULL,
            city VARCHAR(100) NOT NULL,
            area VARCHAR(100) NOT NULL,
            issues TEXT NOT NULL,
            wants_to_participate BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    cur.execute('''
        CREATE TABLE IF NOT EXISTS additional_survey (
            id SERIAL PRIMARY KEY,
            submission_id INTEGER REFERENCES submissions(id),
            support_level VARCHAR(50),
            has_suggestions BOOLEAN,
            suggestions TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    cur.execute('''
        CREATE TABLE IF NOT EXISTS settings (
            id SERIAL PRIMARY KEY,
            key VARCHAR(100) UNIQUE NOT NULL,
            value TEXT NOT NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    cur.execute('''
        INSERT INTO settings (key, value) 
        VALUES 
            ('facebook_url', 'https://facebook.com'),
            ('whatsapp_number', '01000000000')
        ON CONFLICT (key) DO NOTHING
    ''')
    
    conn.commit()
    cur.close()
    conn.close()

CITIES_AND_AREAS = {
    "رأس غارب": [
        "حي الزهور",
        "حي السلام", 
        "حي النصر",
        "منطقة الشاطئ",
        "المنطقة الصناعية"
    ],
    "الغردقة": [
        "الدهار",
        "السقالة",
        "قرية الجونة",
        "مامشا",
        "الأحياء",
        "المنطقة السياحية"
    ]
}

def get_cities():
    return list(CITIES_AND_AREAS.keys())

def get_areas_for_city(city):
    return CITIES_AND_AREAS.get(city, [])
