(function(){
  const api = `${API_BASE_URL}/api/lms`;
  function getToken(){ return localStorage.getItem('token'); }

  function getQuery(name){
    const u = new URL(window.location.href);
    return u.searchParams.get(name);
  }

  function setMsg(text, type){
    const alert = document.getElementById('messageAlert');
    const textEl = document.getElementById('messageText');
    const icon = alert.querySelector('i');
    
    if (!alert || !textEl) return;
    
    if (!text) {
      alert.classList.remove('show');
      return;
    }
    
    textEl.textContent = text;
    alert.className = 'message-alert show ' + (type || 'success');
    
    if (type === 'error') {
      icon.className = 'fas fa-exclamation-circle';
    } else {
      icon.className = 'fas fa-check-circle';
    }
    
    // Auto-hide success messages after 5 seconds
    if (type !== 'error') {
      setTimeout(() => {
        alert.classList.remove('show');
      }, 5000);
    }
  }

  function openPdfBase64(b64, filename){
    const src = `data:application/pdf;base64,${b64}`;
    const win = window.open();
    if (win){ 
      win.document.write(`
        <html>
          <head>
            <title>${filename || 'PDF Viewer'}</title>
            <style>
              body { margin: 0; padding: 0; }
              iframe { width: 100%; height: 100vh; border: 0; }
            </style>
          </head>
          <body>
            <iframe src='${src}'></iframe>
          </body>
        </html>
      `);
    }
  }

  async function viewSubmissionPdf(id){
    const res = await fetch(`${api}/submissions/${id}/pdf`,{ headers:{ 'Authorization': `Bearer ${getToken()}` }});
    const out = await res.json();
    if (!res.ok){ setMsg(out.message || 'Failed to open PDF', 'error'); return; }
    openPdfBase64(out.data.base64, out.data.filename);
  }

  async function loadLesson(lessonId){
    const meta = document.getElementById('lessonMeta');
    try {
      const res = await fetch(`${api}/lessons/${lessonId}`,{ headers:{ 'Authorization': `Bearer ${getToken()}` }});
      const out = await res.json();
      
      if (!res.ok){ 
        meta.innerHTML = `
          <div style="text-align: center; padding: 20px; color: #c00;">
            <i class="fas fa-exclamation-circle" style="font-size: 32px; margin-bottom: 12px;"></i>
            <p>${out.message || 'Failed to load lesson'}</p>
          </div>
        `;
        return;
      }
      
      const l = out.data;
      const dueDate = l.dueDate ? new Date(l.dueDate).toLocaleDateString('en-US', { 
        weekday: 'short', 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
      }) : 'No due date';
      
      meta.innerHTML = `
        <div class="lesson-title">
          <i class="fas fa-book"></i>
          ${l.title || 'Untitled Lesson'}
        </div>
        <div class="lesson-details">
          <div class="detail-item">
            <i class="fas fa-calendar-alt"></i>
            <span>Due: ${dueDate}</span>
          </div>
          ${l.description ? `
            <div class="detail-item">
              <i class="fas fa-info-circle"></i>
              <span>${l.description}</span>
            </div>
          ` : ''}
        </div>
        <button class="view-lesson-btn" id="viewLessonPdf">
          <i class="fas fa-file-pdf"></i>
          View Lesson PDF
        </button>
      `;
      
      const btn = document.getElementById('viewLessonPdf');
      if (btn){ 
        btn.addEventListener('click', async ()=>{
          const r = await fetch(`${api}/lessons/${lessonId}/pdf`,{ headers:{ 'Authorization': `Bearer ${getToken()}` }});
          const d = await r.json();
          if (!r.ok){ setMsg(d.message || 'Failed to open PDF', 'error'); return; }
          openPdfBase64(d.data.base64, d.data.filename);
        });
      }
    } catch (error) {
      meta.innerHTML = `
        <div style="text-align: center; padding: 20px; color: #c00;">
          <i class="fas fa-exclamation-triangle" style="font-size: 32px; margin-bottom: 12px;"></i>
          <p>Unable to load lesson details</p>
        </div>
      `;
    }
  }

  async function loadMySubmission(lessonId){
    const host = document.getElementById('mySubmission');
    try {
      const res = await fetch(`${api}/lessons/${lessonId}/my-submission`,{ headers:{ 'Authorization': `Bearer ${getToken()}` }});
      const out = await res.json();
      
      if (!res.ok){ 
        host.innerHTML = `
          <div class="no-submission">
            <i class="fas fa-exclamation-circle"></i>
            <p>${out.message || 'Failed to load submission'}</p>
          </div>
        `;
        return;
      }
      
      if (!out.data){ 
        host.innerHTML = `
          <div class="no-submission">
            <i class="fas fa-inbox"></i>
            <p>No submission yet</p>
          </div>
        `;
        return;
      }
      
      const s = out.data;
      const isGraded = s.grade != null;
      
      host.innerHTML = `
        <div class="submission-info">
          <div class="submission-status-badge ${isGraded ? 'status-graded' : 'status-submitted'}">
            <i class="fas ${isGraded ? 'fa-award' : 'fa-check-circle'}"></i>
            <span>${isGraded ? 'Graded' : 'Submitted - Awaiting Review'}</span>
          </div>
          
          ${isGraded ? `
            <div class="grade-display">
              <i class="fas fa-star"></i>
              <div class="grade-info">
                <div class="grade-label">Your Grade</div>
                <div class="grade-value">${s.grade}</div>
              </div>
            </div>
          ` : ''}
          
          ${s.feedback ? `
            <div class="feedback-box">
              <div class="feedback-label">
                <i class="fas fa-comment-dots"></i>
                Teacher's Feedback
              </div>
              <div class="feedback-text">${s.feedback}</div>
            </div>
          ` : ''}
          
          <button class="view-submission-btn" id="viewMySubmission">
            <i class="fas fa-file-pdf"></i>
            View My Submitted PDF
          </button>
        </div>
      `;
      
      const btn = document.getElementById('viewMySubmission');
      if (btn){ btn.addEventListener('click', ()=> viewSubmissionPdf(s._id)); }
    } catch (error) {
      host.innerHTML = `
        <div class="no-submission">
          <i class="fas fa-exclamation-triangle"></i>
          <p>Unable to load submission status</p>
        </div>
      `;
    }
  }

  function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }

  function setupFileUpload() {
    const fileInput = document.getElementById('answerPdf');
    const uploadArea = document.getElementById('uploadArea');
    const fileInfo = document.getElementById('fileInfo');
    const fileName = document.getElementById('fileName');
    const fileSize = document.getElementById('fileSize');
    const removeBtn = document.getElementById('removeFile');
    const submitBtn = document.getElementById('submitBtn');

    function handleFile(file) {
      if (!file) return;
      
      // Validate file type
      if (file.type !== 'application/pdf') {
        setMsg('Please upload a PDF file only', 'error');
        return;
      }
      
      // Validate file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        setMsg('File size must be less than 10MB', 'error');
        return;
      }
      
      fileName.textContent = file.name;
      fileSize.textContent = formatFileSize(file.size);
      fileInfo.classList.add('show');
      submitBtn.disabled = false;
      setMsg('');
    }

    function resetFile() {
      fileInput.value = '';
      fileInfo.classList.remove('show');
      submitBtn.disabled = true;
    }

    // Click to upload
    uploadArea.addEventListener('click', () => {
      fileInput.click();
    });

    // File input change
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      handleFile(file);
    });

    // Remove file
    removeBtn.addEventListener('click', resetFile);

    // Drag and drop
    uploadArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadArea.classList.add('drag-over');
    });

    uploadArea.addEventListener('dragleave', () => {
      uploadArea.classList.remove('drag-over');
    });

    uploadArea.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadArea.classList.remove('drag-over');
      const file = e.dataTransfer.files[0];
      if (file) {
        fileInput.files = e.dataTransfer.files;
        handleFile(file);
      }
    });
  }

  function fileToBase64(file){
    return new Promise((resolve,reject)=>{
      const reader = new FileReader();
      reader.onload = ()=> resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function submit(e){
    e.preventDefault();
    setMsg('');
    
    const submitBtn = document.getElementById('submitBtn');
    const originalText = submitBtn.innerHTML;
    
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<div class="loading-spinner"></div><span>Uploading...</span>';
    
    const lessonId = getQuery('lessonId');
    const file = document.getElementById('answerPdf').files[0];
    
    if (!lessonId || !file){ 
      setMsg('Missing lesson or file', 'error');
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
      return;
    }
    
    try {
      const dataUrl = await fileToBase64(file);
      const body = { 
        lessonId, 
        pdf: { 
          filename: file.name, 
          mimeType: file.type || 'application/pdf', 
          size: file.size, 
          data: dataUrl 
        } 
      };
      
      const res = await fetch(`${api}/submissions`,{
        method:'POST',
        headers:{ 'Authorization': `Bearer ${getToken()}`, 'Content-Type':'application/json' },
        body: JSON.stringify(body)
      });
      
      const out = await res.json();
      
      if (!res.ok){ 
        setMsg(out.message || 'Failed to submit', 'error');
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
        return;
      }
      
      setMsg('✓ Answer submitted successfully!', 'success');
      
      // Reset form
      document.getElementById('answerPdf').value = '';
      document.getElementById('fileInfo').classList.remove('show');
      submitBtn.innerHTML = originalText;
      
      // Reload submission status
      loadMySubmission(lessonId);
      
    } catch (error) {
      setMsg('Network error. Please try again.', 'error');
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  }

  document.addEventListener('DOMContentLoaded', ()=>{
    const lessonId = getQuery('lessonId');
    
    if (!lessonId){ 
      setMsg('No lesson specified', 'error');
      return;
    }
    
    const form = document.getElementById('submitForm');
    if (form) form.addEventListener('submit', submit);
    
    setupFileUpload();
    loadLesson(lessonId);
    loadMySubmission(lessonId);
  });
})();