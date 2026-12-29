(function(){
  const api = `${API_BASE_URL}/api/lms`;
  
  // DEBUG: Log API base URL and endpoints



  function getToken(){ return localStorage.getItem('token'); }

  function notify(msg, type){
    const el = document.getElementById('createLessonMsg');
    if (!el) return;
    
    const icon = el.querySelector('i');
    const span = el.querySelector('span');
    
    if (span) {
      span.textContent = msg;
    } else {
      el.textContent = msg;
    }
    
    // Update icon and color based on type
    if (icon) {
      switch(type) {
        case 'error':
          icon.className = 'fas fa-exclamation-circle';
          break;
        case 'success':
          icon.className = 'fas fa-check-circle';
          break;
        case 'info':
          icon.className = 'fas fa-info-circle';
          break;
        default:
          icon.className = 'fas fa-check-circle';
      }
    }
    
    el.style.color = type === 'error' ? '#dc3545' : type === 'info' ? '#17a2b8' : '#28a745';
    el.style.display = 'flex';
    
    // Auto-hide after 3 seconds for non-error messages
    if (type !== 'error') {
      setTimeout(() => {
        el.style.display = 'none';
      }, 3000);
    }
  }

  function fileToBase64(file){
    return new Promise((resolve, reject)=>{
      const reader = new FileReader();
      reader.onload = ()=> resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function setupFileInput() {
    const fileInput = document.getElementById('lessonPdf');
    const fileLabel = document.querySelector('.file-input-label span');
    
    if (fileInput && fileLabel) {
      fileInput.addEventListener('change', function() {
        if (this.files && this.files[0]) {
          const fileName = this.files[0].name;
          const fileSize = (this.files[0].size / 1024 / 1024).toFixed(2);
          fileLabel.textContent = `${fileName} (${fileSize}MB)`;
        } else {
          fileLabel.textContent = 'Choose PDF file';
        }
      });
    }
  }

  function openPdfBase64(b64, filename){
    const src = `data:application/pdf;base64,${b64}`;
    const win = window.open();
    if (win){
      win.document.write(`<iframe src='${src}' style='width:100%;height:100%;border:0'></iframe>`);
    } else {
      const a = document.createElement('a');
      a.href = src; a.download = filename || 'file.pdf'; a.click();
    }
  }

  async function loadTeacherClasses(){
    const sel = document.getElementById('classSelect');
    if (!sel) return;
    
    try {
      sel.innerHTML = `<option value=''>Loading classes...</option>`;
      
      const res = await fetch(`${API_BASE_URL}/api/teacher/classes`, {
        method: 'GET',
        headers: { 
          'Authorization': `Bearer ${getToken()}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!res.ok) {
        const errData = await res.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errData.message || `HTTP ${res.status}`);
      }
      
      const data = await res.json();

      
      // Extract classes array from response
      let classes = data?.data?.classes || [];
      
      if (!Array.isArray(classes)) {
        console.error('Classes is not an array:', classes);
        classes = [];
      }

      
      if (classes.length === 0) {
        sel.innerHTML = `<option value=''>No classes assigned</option>`;
        console.warn('⚠️ No classes found for this teacher');
        notify('You have no classes assigned. Please contact your administrator.', 'warning');
        return;
      }
      
      // Build options
      let html = `<option value=''>Select a class</option>`;
      classes.forEach(cls => {
        html += `<option value='${cls._id}'>${cls.name}</option>`;
      });
      
      sel.innerHTML = html;

      notify('Classes loaded successfully', 'success');
        
    } catch (error) {
      console.error('❌ Failed to load classes:', error.message);
      sel.innerHTML = `<option value=''>Error loading classes</option>`;
      notify(`Error loading classes: ${error.message}`, 'error');
    }
  }

  async function createLesson(e){
    e.preventDefault();
    
    const title = document.getElementById('lessonTitle').value.trim();
    const classId = document.getElementById('classSelect').value;
    const dueDate = document.getElementById('dueDate').value;
    const desc = document.getElementById('lessonDesc').value.trim();
    const file = document.getElementById('lessonPdf').files[0];
    
    // Enhanced validation
    if (!title) {
      return notify('Please enter a lesson title', 'error');
    }
    
    if (!classId) {
      return notify('Please select a class', 'error');
    }
    
    if (!file) {
      return notify('Please select a PDF file', 'error');
    }
    
    // Validate file type
    if (file.type !== 'application/pdf') {
      return notify('Please select a PDF file only', 'error');
    }
    
    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return notify('File size must be less than 10MB', 'error');
    }
    
    try {
      notify('Uploading lesson...', 'info');
      const dataUrl = await fileToBase64(file);

      const body = { 
        title, 
        description: desc, 
        classId, 
        dueDate: dueDate || undefined,
        pdf: { 
          filename: file.name, 
          mimeType: file.type || 'application/pdf', 
          size: file.size, 
          data: dataUrl 
        }
      };

      const res = await fetch(`${api}/lessons`,{
        method:'POST',
        headers:{ 
          'Authorization': `Bearer ${getToken()}`, 
          'Content-Type':'application/json' 
        },
        body: JSON.stringify(body)
      });
      
      const out = await res.json();
      
      if (!res.ok){ 
        console.error('Create lesson failed:', {
          status: res.status,
          message: out.message,
          body: out
        });
        throw new Error(out.message || 'Failed to create lesson');
      }
      
      notify('Lesson created successfully!', 'success');
      document.getElementById('createLessonForm').reset();
      
      // Reset file input label
      const fileLabel = document.querySelector('.file-input-label span');
      if (fileLabel) {
        fileLabel.textContent = 'Choose PDF file';
      }
      
      await Promise.all([loadLessons(), loadLessonsIntoSubmissionSelect()]);
      
    } catch (error) {
      console.error('Create lesson error:', error);
      notify(error.message || 'Failed to create lesson', 'error');
    }
  }

  async function loadLessons(){
    const res = await fetch(`${api}/lessons`,{ headers:{ 'Authorization': `Bearer ${getToken()}` }});
    const out = await res.json();
    const host = document.getElementById('lessonsList');
    if (!res.ok){ host.textContent = out.message || 'Failed to load'; return; }
    const list = out.data || [];
    if (!list.length){ host.textContent = 'No lessons yet'; return; }
    host.innerHTML = list.map(l=>{
      const due = l.dueDate ? new Date(l.dueDate).toLocaleDateString() : '—';
      return `<div class='card' style='padding:12px;margin:8px 0;border:1px solid #eee;border-radius:8px;'>
        <div style='display:flex;justify-content:space-between;gap:8px;align-items:center;'>
          <div>
            <div style='font-weight:600'>${l.title}</div>
            <div style='font-size:12px;color:#666;'>Due: ${due}</div>
          </div>
          <div style='display:flex;gap:8px;'>
            <button data-id='${l._id}' class='viewLessonBtn action-btn-small btn-view'>
              <i class="fas fa-file-pdf"></i><span>View PDF</span>
            </button>
          </div>
        </div>
      </div>`;
    }).join('');
    host.querySelectorAll('.viewLessonBtn').forEach(btn=>{
      btn.addEventListener('click', ()=> viewLessonPdf(btn.dataset.id));
    });
  }

  async function viewLessonPdf(lessonId){
    const res = await fetch(`${api}/lessons/${lessonId}/pdf`,{
      headers:{ 'Authorization': `Bearer ${getToken()}` }
    });
    const out = await res.json();
    if (!res.ok) return notify(out.message || 'Failed to fetch PDF', 'error');
    const d = out.data || {};
    openPdfBase64(d.base64, d.filename);
  }

  async function loadLessonsIntoSubmissionSelect(){
    const sel = document.getElementById('submissionLessonSelect');
    if (!sel) return;
    const res = await fetch(`${api}/lessons`,{ headers:{ 'Authorization': `Bearer ${getToken()}` }});
    const out = await res.json();
    if (!res.ok){ sel.innerHTML = `<option value=''>Failed to load lessons</option>`; return; }
    const list = out.data || [];
    sel.innerHTML = `<option value=''>Choose a lesson</option>` + list.map(l=>`<option value='${l._id}'>${l.title}</option>`).join('');
  }

  async function loadSubmissions(){
    const lessonId = document.getElementById('submissionLessonSelect').value;
    const host = document.getElementById('submissionsList');
    if (!lessonId){ host.textContent = 'Select a lesson to view submissions.'; return; }
    const res = await fetch(`${api}/submissions?lessonId=${encodeURIComponent(lessonId)}`,{
      headers:{ 'Authorization': `Bearer ${getToken()}` }
    });
    const out = await res.json();
    if (!res.ok){ host.textContent = out.message || 'Failed to load submissions'; return; }
    const list = out.data || [];
    if (!list.length){ host.textContent = 'No submissions yet'; return; }
    host.innerHTML = list.map(s=>{
      const student = s.studentId || {};
      const name = [student.firstName, student.lastName].filter(Boolean).join(' ') || student.fullName || student.indexNo || 'Student';
      const grade = (s.grade == null) ? 'Not graded' : `${s.grade}`;
      return `<div class='submission-item'>
        <div class='submission-header'>
          <div class='student-name'>
            <i class="fas fa-user-graduate"></i>
            <span>${name}</span>
          </div>
          <div class='submission-status ${s.grade == null ? 'status-submitted' : 'status-graded'}'>
            <i class="fas ${s.grade == null ? 'fa-hourglass-half' : 'fa-check-circle'}"></i>
            <span>${grade}</span>
          </div>
        </div>
        <div class='submission-actions'>
          <button data-id='${s._id}' class='viewSubmissionBtn action-btn-small btn-view'>
            <i class="fas fa-file-pdf"></i><span>View PDF</span>
          </button>
        </div>
        <div class='grading-form'>
          <input type='number' min='0' max='100' placeholder='Grade' class='gradeInput' data-id='${s._id}'>
          <textarea placeholder='Feedback (optional)' class='feedbackInput' data-id='${s._id}'></textarea>
          <button data-id='${s._id}' class='gradeBtn btn-grade'>
            <i class="fas fa-save"></i><span>Save</span>
          </button>
        </div>
      </div>`;
    }).join('');

    host.querySelectorAll('.viewSubmissionBtn').forEach(btn=>{
      btn.addEventListener('click', ()=> viewSubmissionPdf(btn.dataset.id));
    });
    host.querySelectorAll('.gradeBtn').forEach(btn=>{
      btn.addEventListener('click', ()=> gradeSubmission(btn.dataset.id));
    });
  }

  async function viewSubmissionPdf(id){
    const res = await fetch(`${api}/submissions/${id}/pdf`,{
      headers:{ 'Authorization': `Bearer ${getToken()}` }
    });
    const out = await res.json();
    if (!res.ok) return notify(out.message || 'Failed to fetch submission', 'error');
    const d = out.data || {};
    openPdfBase64(d.base64, d.filename);
  }

  async function gradeSubmission(id){
    const gradeEl = document.querySelector(`.gradeInput[data-id='${id}']`);
    const feedbackEl = document.querySelector(`.feedbackInput[data-id='${id}']`);
    const grade = gradeEl && gradeEl.value;
    const feedback = feedbackEl && feedbackEl.value;
    if (grade == null || grade === '') return notify('Enter grade', 'error');
    const res = await fetch(`${api}/submissions/${id}/grade`,{
      method:'POST',
      headers:{ 'Authorization': `Bearer ${getToken()}`, 'Content-Type':'application/json' },
      body: JSON.stringify({ grade: Number(grade), feedback })
    });
    const out = await res.json();
    if (!res.ok) return notify(out.message || 'Failed to save grade', 'error');
    notify('Grade saved');
    loadSubmissions();
  }

  document.addEventListener('DOMContentLoaded', ()=>{
    const form = document.getElementById('createLessonForm');
    if (form) form.addEventListener('submit', createLesson);
    
    // Setup file input functionality
    setupFileInput();
    
    // Load initial data
    loadTeacherProfile();
    loadTeacherClasses();
    loadLessons();
    loadLessonsIntoSubmissionSelect();
    
    const sel = document.getElementById('submissionLessonSelect');
    if (sel) sel.addEventListener('change', loadSubmissions);
  });
})();
