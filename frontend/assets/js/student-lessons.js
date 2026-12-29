(function () {
  const api = `${API_BASE_URL}/api/lms`;
  function getToken() { return localStorage.getItem('token'); }

  function openPdfBase64(b64, filename) {
    const src = `data:application/pdf;base64,${b64}`;
    const win = window.open();
    if (win) {
      win.document.write(`
        <html>
          <head>
            <title>${filename || 'Lesson PDF'}</title>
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

  async function viewLessonPdf(id) {
    const res = await fetch(`${api}/lessons/${id}/pdf`, { headers: { 'Authorization': `Bearer ${getToken()}` } });
    const out = await res.json();
    if (!res.ok) { alert(out.message || 'Failed to load PDF'); return; }
    openPdfBase64(out.data.base64, out.data.filename);
  }

  function goSubmit(lessonId) {
    window.location.href = `student-submit.html?lessonId=${encodeURIComponent(lessonId)}`;
  }

  function getDueBadgeHtml(dueDate) {
    if (!dueDate) return '';
    const due = new Date(dueDate);
    const now = new Date();
    const diffDays = Math.ceil((due - now) / (1000 * 60 * 60 * 24));

    let badgeClass = 'due-badge';
    let text = due.toLocaleDateString();

    if (diffDays < 0) {
      badgeClass += ' overdue';
      text = `Overdue - ${text}`;
    } else if (diffDays <= 3) {
      badgeClass += ' upcoming';
      text = `Due Soon - ${text}`;
    } else {
      text = `Due: ${text}`;
    }

    return `<div class="${badgeClass}">
      <i class="fas fa-calendar-alt"></i>
      ${text}
    </div>`;
  }

  function getSubmissionBadgeHtml(sub){
    if (!sub) {
      return `<div class="meta-item" style="background:#ffad33;color:white">
        <i class="fas fa-circle-notch" style="color:white"></i>
        <span>Not submitted</span>
      </div>`;
    }

    const pieces = [];
    pieces.push(`<div class="meta-item" style="background:#32cd32;color:white">
      <i class="fas fa-check-circle" style="color:white"></i>
      <span>Submitted</span>
    </div>`);

    if (sub.grade != null) {
      pieces.push(`<div class="meta-item" style="background:#4169e1;color:white">
        <i class="fas fa-star" style="color:white"></i>
        <span>Grade: <strong>${sub.grade}</strong></span>
      </div>`);
    } else {
      pieces.push(`<div class="meta-item" style="background:#ff6347;color:white">
        <i class="fas fa-hourglass-half" style="color:white"></i>
        <span>Waiting for grading</span>
      </div>`);
    }

    if (sub.feedback) {
      pieces.push(`<div class="meta-item" style="background:#9370db;color:white">
        <i class="fas fa-comment-dots" style="color:white"></i>
        <span>${sub.feedback}</span>
      </div>`);
    }

    return pieces.join('');
  }

  async function load() {
    const host = document.getElementById('lessonsList');
    const statsBar = document.getElementById('statsBar');

    try {
      const res = await fetch(`${api}/lessons`, { headers: { 'Authorization': `Bearer ${getToken()}` } });
      const out = await res.json();

      if (!res.ok) {
        host.innerHTML = `
          <div class="empty-state">
            <i class="fas fa-exclamation-circle"></i>
            <h3>Unable to Load Lessons</h3>
            <p>${out.message || 'Failed to load lessons. Please try again.'}</p>
          </div>
        `;
        return;
      }

      const list = out.data || [];

      if (!list.length) {
        host.innerHTML = `
          <div class="empty-state">
            <i class="fas fa-inbox"></i>
            <h3>No Lessons Yet</h3>
            <p>Your teacher hasn't posted any lessons yet. Check back soon!</p>
          </div>
        `;
        return;
      }

      // Fetch submission for each lesson in parallel
      const submissions = await Promise.all(list.map(async (lesson) => {
        try {
          const r = await fetch(`${api}/lessons/${lesson._id}/my-submission`, {
            headers: { 'Authorization': `Bearer ${getToken()}` }
          });
          const d = await r.json();
          if (!r.ok) return null;
          return d.data || null;
        } catch (_) {
          return null;
        }
      }));

      // Stats: total and submitted
      if (statsBar) {
        const totalLessons = list.length;
        const submittedCount = submissions.filter(Boolean).length;
        const gradedCount = submissions.filter(s => s && s.grade != null).length;

        statsBar.style.display = 'flex';
        statsBar.className = 'stats-bar';
        statsBar.innerHTML = `
          <div class="stat-item">
            <div class="stat-value">${totalLessons}</div>
            <div class="stat-label">Total Lessons</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">${submittedCount}</div>
            <div class="stat-label">Submitted</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">${gradedCount}</div>
            <div class="stat-label">Graded</div>
          </div>
        `;
      }

      // Render lessons with submission status
      host.innerHTML = `<div class="lessons-grid">
        ${list.map((l, idx) => {
        const sub = submissions[idx];
        return `
            <div class="lesson-card">
              <div class="lesson-header">
                <div class="lesson-info">
                  <h3 class="lesson-title">${l.title || 'Untitled Lesson'}</h3>
                  <div class="lesson-meta">
                    <div class="meta-item">
                      <i class="fas fa-book"></i>
                      <span>Lesson Material</span>
                    </div>
                    ${l.description ? `
                      <div class="meta-item">
                        <i class="fas fa-info-circle"></i>
                        <span>${l.description}</span>
                      </div>
                    ` : ''}
                    ${getSubmissionBadgeHtml(sub)}
                  </div>
                </div>
                ${getDueBadgeHtml(l.dueDate)}
              </div>
              <div class="lesson-actions">
                <button class="action-btn1 view-btn1" data-id="${l._id}">
                  <i class="fas fa-file-pdf"></i>
                  View PDF
                </button>
                <button class="action-btn1 submit-btn" data-id="${l._id}">
                  <i class="fas fa-paper-plane"></i>
                  ${sub ? 'Resubmit Answer' : 'Submit Answer'}
                </button>
              </div>
            </div>
          `;
      }).join('')}
      </div>`;

      host.querySelectorAll('.view-btn1').forEach(b =>
        b.addEventListener('click', () => viewLessonPdf(b.dataset.id))
      );
      host.querySelectorAll('.submit-btn').forEach(b =>
        b.addEventListener('click', () => goSubmit(b.dataset.id))
      );
    } catch (error) {
      const host = document.getElementById('lessonsList');
      if (host) {
        host.innerHTML = `
          <div class="empty-state">
            <i class="fas fa-exclamation-triangle"></i>
            <h3>Connection Error</h3>
            <p>Unable to connect to the server. Please check your internet connection.</p>
          </div>
        `;
      }
    }
  }

  document.addEventListener('DOMContentLoaded', load);
})();
