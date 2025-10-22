let currentSubmissionId = null;
let longPressTimer = null;
const LONG_PRESS_DURATION = 2000;

document.addEventListener('DOMContentLoaded', function() {
    loadCities();
    setupCityAreaSelector();
    setupParticipateButtons();
    setupSuggestionButtons();
    setupMainForm();
    setupSurveyForm();
    setupAutoScroll();
    setupCannonLongPress();
});

function loadCities() {
    fetch('/api/cities')
        .then(response => response.json())
        .then(cities => {
            const citySelect = document.getElementById('city');
            cities.forEach(city => {
                const option = document.createElement('option');
                option.value = city;
                option.textContent = city;
                citySelect.appendChild(option);
            });
        });
}

function setupCityAreaSelector() {
    const citySelect = document.getElementById('city');
    const areaSelect = document.getElementById('area');
    
    citySelect.addEventListener('change', function() {
        const city = this.value;
        areaSelect.innerHTML = '<option value="">اختر المنطقة</option>';
        
        if (city) {
            fetch(`/api/areas/${city}`)
                .then(response => response.json())
                .then(areas => {
                    areas.forEach(area => {
                        const option = document.createElement('option');
                        option.value = area;
                        option.textContent = area;
                        areaSelect.appendChild(option);
                    });
                    areaSelect.disabled = false;
                });
        } else {
            areaSelect.disabled = true;
        }
    });
}

function setupParticipateButtons() {
    const buttons = document.querySelectorAll('#mainForm .btn-3d');
    const participateInput = document.getElementById('participate');
    
    buttons.forEach(button => {
        button.addEventListener('click', function() {
            buttons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
            participateInput.value = this.dataset.value;
        });
    });
}

function setupSuggestionButtons() {
    const hasSuggestionsBtn = document.getElementById('hasSuggestions');
    const noSuggestionsBtn = document.getElementById('noSuggestions');
    const suggestionsGroup = document.getElementById('suggestionsGroup');
    const hasSuggestionsInput = document.getElementById('has_suggestions');
    
    hasSuggestionsBtn.addEventListener('click', function() {
        hasSuggestionsBtn.classList.add('active');
        noSuggestionsBtn.classList.remove('active');
        suggestionsGroup.style.display = 'block';
        hasSuggestionsInput.value = 'yes';
    });
    
    noSuggestionsBtn.addEventListener('click', function() {
        noSuggestionsBtn.classList.add('active');
        hasSuggestionsBtn.classList.remove('active');
        suggestionsGroup.style.display = 'none';
        hasSuggestionsInput.value = 'no';
        document.getElementById('suggestions').value = '';
    });
}

function setupMainForm() {
    const form = document.getElementById('mainForm');
    
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const participate = document.getElementById('participate').value;
        if (!participate) {
            alert('يرجى اختيار إذا كنت تريد المشاركة في الحملة');
            return;
        }
        
        const formData = {
            name: document.getElementById('name').value,
            phone: document.getElementById('phone').value,
            city: document.getElementById('city').value,
            area: document.getElementById('area').value,
            issues: document.getElementById('issues').value,
            wants_to_participate: participate === 'yes'
        };
        
        fetch('/api/submit', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                currentSubmissionId = data.submission_id;
                showModal('survey-modal');
            } else {
                alert(data.message || 'حدث خطأ، يرجى المحاولة مرة أخرى');
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('حدث خطأ، يرجى المحاولة مرة أخرى');
        });
    });
}

function setupSurveyForm() {
    const form = document.getElementById('surveyForm');
    
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const hasSuggestions = document.getElementById('has_suggestions').value;
        if (!hasSuggestions) {
            alert('يرجى اختيار إذا كان لديك اقتراحات');
            return;
        }
        
        const surveyData = {
            submission_id: currentSubmissionId,
            support_level: document.querySelector('input[name="support_level"]:checked').value,
            has_suggestions: hasSuggestions === 'yes',
            suggestions: document.getElementById('suggestions').value
        };
        
        fetch('/api/submit_survey', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(surveyData)
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                hideModal('survey-modal');
                showModal('thank-you-modal');
            } else {
                alert(data.message || 'حدث خطأ، يرجى المحاولة مرة أخرى');
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('حدث خطأ، يرجى المحاولة مرة أخرى');
        });
    });
}

function setupAutoScroll() {
    let hasScrolled = false;
    
    window.addEventListener('scroll', function() {
        if (window.scrollY > 100) {
            hasScrolled = true;
        }
    });
    
    setTimeout(() => {
        if (!hasScrolled) {
            const formSection = document.getElementById('form-section');
            formSection.scrollIntoView({ behavior: 'smooth' });
        }
    }, 3000);
}

function setupCannonLongPress() {
    const cannon = document.getElementById('cannon');
    
    cannon.addEventListener('mousedown', startLongPress);
    cannon.addEventListener('touchstart', startLongPress);
    cannon.addEventListener('mouseup', cancelLongPress);
    cannon.addEventListener('mouseleave', cancelLongPress);
    cannon.addEventListener('touchend', cancelLongPress);
    cannon.addEventListener('touchcancel', cancelLongPress);
}

function startLongPress(e) {
    e.preventDefault();
    longPressTimer = setTimeout(() => {
        showModal('admin-panel-modal');
    }, LONG_PRESS_DURATION);
}

function cancelLongPress() {
    if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
    }
}

function showModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.style.display = 'block';
}

function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.style.display = 'none';
}

function closeAdminPanel() {
    hideModal('admin-panel-modal');
}

const adminPasswordForm = document.getElementById('adminPasswordForm');
if (adminPasswordForm) {
    adminPasswordForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const password = document.getElementById('admin-password').value;
        
        if (password === 'zcannon') {
            window.location.href = '/dashboard';
        } else {
            alert('كلمة السر غير صحيحة');
        }
    });
}
