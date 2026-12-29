(function(){
  const api = `${API_BASE_URL}/api/lms`;
  
  function getToken(){ 
    return localStorage.getItem('token'); 
  }

  function formatDate(dateString) {
    if (!dateString) return '—';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function getGradeColor(grade) {
    if (grade === null || grade === undefined) return '#ffad33';
    if (grade >= 80) return '#32cd32';
    if (grade >= 60) return '#4169e1';
    if (grade >= 40) return '#ff8c00';
    return '#dc3545';
  }

  function getGradeLabel(grade) {
    if (grade === null || grade === undefined) return 'Pending';
    if (grade >= 80) return 'Excellent';
    if (grade >= 60) return 'Good';
    if (grade >= 40) return 'Fair';
    return 'Needs Improvement';
  }

  async function loadStudentMarks() {
    const container = document.getElementById('studentMarksContainer');
    if (!container) return;

    try {
      const res = await fetch(`${api}/my-grades`, {
        headers: { 'Authorization': `Bearer ${getToken()}` }
      });

      const out = await res.json();
      if (!res.ok) {
        container.innerHTML = `
          <div class="empty-state">
            <i class="fas fa-exclamation-circle"></i>
            <h3>Unable to Load Marks</h3>
            <p>${out.message || 'Failed to load your grades.'}</p>
          </div>
        `;
        return;
      }

      const submissions = out.data || [];

      // Separate graded and ungraded
      const graded = submissions.filter(s => s.grade != null);
      const ungraded = submissions.filter(s => s.grade == null);

      // Calculate stats
      const totalSubmissions = submissions.length;
      const gradedCount = graded.length;
      const averageGrade = gradedCount > 0 
        ? Math.round(graded.reduce((sum, s) => sum + s.grade, 0) / gradedCount)
        : 0;

      let html = `
        <div class="marks-stats">
          <div class="stat-card">
            <div class="stat-number">${totalSubmissions}</div>
            <div class="stat-label">Total Assignments</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">${gradedCount}</div>
            <div class="stat-label">Graded</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">${gradedCount > 0 ? averageGrade : '—'}</div>
            <div class="stat-label">Average Grade</div>
          </div>
        </div>
      `;

      if (submissions.length === 0) {
        html += `
          <div class="empty-state" style="padding: 40px 20px; text-align: center;">
            <i class="fas fa-inbox"></i>
            <h3>No Submissions Yet</h3>
            <p>You haven't submitted any assignments yet. Visit the Academic Activity page to get started!</p>
          </div>
        `;
        container.innerHTML = html;
        return;
      }

      // Graded assignments section
      if (graded.length > 0) {
        html += `
          <div class="marks-section">
            <h3 class="section-header">
              <i class="fas fa-check-circle"></i>
              Graded Assignments
            </h3>
            <div class="marks-table-wrapper">
              <table class="marks-table">
                <thead>
                  <tr>
                    <th>Assignment</th>
                    <th>Due Date</th>
                    <th>Your Grade</th>
                    <th>Status</th>
                    <th>Feedback</th>
                  </tr>
                </thead>
                <tbody>
                  ${graded.map(s => `
                    <tr>
                      <td class="assignment-name">
                        <i class="fas fa-book"></i>
                        ${s.lessonId?.title || 'Untitled'}
                      </td>
                      <td>${formatDate(s.lessonId?.dueDate)}</td>
                      <td>
                        <div class="grade-badge" style="background-color: ${getGradeColor(s.grade)};">
                          ${s.grade}
                        </div>
                      </td>
                      <td>
                        <span class="status-badge status-graded">
                          <i class="fas fa-award"></i>
                          ${getGradeLabel(s.grade)}
                        </span>
                      </td>
                      <td class="feedback-cell" title="${s.feedback || 'No feedback'}">
                        ${s.feedback ? `<i class="fas fa-comment-dots"></i> ${s.feedback.substring(0, 30)}...` : '—'}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }

      // Ungraded assignments section
      if (ungraded.length > 0) {
        html += `
          <div class="marks-section">
            <h3 class="section-header">
              <i class="fas fa-hourglass-half"></i>
              Pending Grading
            </h3>
            <div class="marks-table-wrapper">
              <table class="marks-table">
                <thead>
                  <tr>
                    <th>Assignment</th>
                    <th>Submitted Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${ungraded.map(s => `
                    <tr>
                      <td class="assignment-name">
                        <i class="fas fa-book"></i>
                        ${s.lessonId?.title || 'Untitled'}
                      </td>
                      <td>${formatDate(s.createdAt)}</td>
                      <td>
                        <span class="status-badge status-pending">
                          <i class="fas fa-hourglass-half"></i>
                          Awaiting Review
                        </span>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }

      container.innerHTML = html;

    } catch (error) {
      console.error('Error loading marks:', error);
      container.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-exclamation-triangle"></i>
          <h3>Connection Error</h3>
          <p>Unable to load your marks. Please check your connection and try again.</p>
        </div>
      `;
    }
  }

  // Public function to load marks
  window.loadStudentMarks = loadStudentMarks;

  // Load marks when page loads
  document.addEventListener('DOMContentLoaded', loadStudentMarks);
})();
