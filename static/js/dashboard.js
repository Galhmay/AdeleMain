document.addEventListener('DOMContentLoaded', function() {
    loadSubmissions();
    loadSurveys();
    setupSettingsForm();
    updateStats();
});

function switchTab(tabName) {
    const tabs = document.querySelectorAll('.tab');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabs.forEach(tab => tab.classList.remove('active'));
    tabContents.forEach(content => content.classList.remove('active'));
    
    event.target.classList.add('active');
    document.getElementById(tabName + '-tab').classList.add('active');
    
    if (tabName === 'submissions') {
        loadSubmissions();
    } else if (tabName === 'surveys') {
        loadSurveys();
    }
}

function applyFilters() {
    loadSubmissions();
}

function loadSubmissions() {
    const search = document.getElementById('searchInput').value;
    const city = document.getElementById('cityFilter').value;
    
    let url = '/api/dashboard/submissions?';
    if (search) url += `search=${encodeURIComponent(search)}&`;
    if (city) url += `city=${encodeURIComponent(city)}&`;
    
    fetch(url)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                displaySubmissions(data.data);
                updateStats();
            }
        })
        .catch(error => console.error('Error:', error));
}

function displaySubmissions(submissions) {
    const tbody = document.getElementById('submissionsTable');
    tbody.innerHTML = '';
    
    submissions.forEach(sub => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${sub.created_at}</td>
            <td>${sub.name}</td>
            <td>${sub.phone}</td>
            <td>${sub.city}</td>
            <td>${sub.area}</td>
            <td>${sub.issues}</td>
            <td>
                <span class="badge ${sub.wants_to_participate ? 'badge-yes' : 'badge-no'}">
                    ${sub.wants_to_participate ? 'نعم' : 'لا'}
                </span>
            </td>
        `;
    });
}

function loadSurveys() {
    fetch('/api/dashboard/surveys')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                displaySurveys(data.data);
            }
        })
        .catch(error => console.error('Error:', error));
}

function displaySurveys(surveys) {
    const tbody = document.getElementById('surveysTable');
    tbody.innerHTML = '';
    
    const supportLevelMap = {
        'high': 'تأييد قوي',
        'medium': 'تأييد متوسط',
        'low': 'تأييد ضعيف'
    };
    
    surveys.forEach(survey => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${survey.created_at}</td>
            <td>${survey.name}</td>
            <td>${survey.phone}</td>
            <td>${supportLevelMap[survey.support_level] || survey.support_level}</td>
            <td>
                <span class="badge ${survey.has_suggestions ? 'badge-yes' : 'badge-no'}">
                    ${survey.has_suggestions ? 'نعم' : 'لا'}
                </span>
            </td>
            <td>${survey.suggestions || '-'}</td>
        `;
    });
}

function setupSettingsForm() {
    const form = document.getElementById('settingsForm');
    
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const data = {
            facebook_url: document.getElementById('facebook_url').value,
            whatsapp_number: document.getElementById('whatsapp_number').value
        };
        
        fetch('/api/settings', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        })
        .then(response => response.json())
        .then(result => {
            if (result.success) {
                alert('تم حفظ الإعدادات بنجاح');
            } else {
                alert('حدث خطأ أثناء الحفظ');
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('حدث خطأ أثناء الحفظ');
        });
    });
}

function updateStats() {
    fetch('/api/dashboard/submissions')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                const total = data.data.length;
                const participants = data.data.filter(s => s.wants_to_participate).length;
                
                document.getElementById('totalSubmissions').textContent = total;
                document.getElementById('totalParticipants').textContent = participants;
            }
        });
    
    fetch('/api/dashboard/surveys')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                document.getElementById('totalSurveys').textContent = data.data.length;
            }
        });
}
