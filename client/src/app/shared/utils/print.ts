export function printReport(report: any): void {
  const content = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Week ${report.weekNumber} Status Report</title>
      <style>
        body { font-family: sans-serif; padding: 2rem; color: #1e293b; }
        h1 { font-size: 1.5rem; font-weight: 700; margin-bottom: 1.5rem; }
        h2 { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.1em; color: #94a3b8; margin-top: 1.5rem; margin-bottom: 0.5rem; }
        p { font-size: 0.875rem; margin: 0.25rem 0; }
        li { font-size: 0.875rem; margin: 0.25rem 0; }
        .overdue { color: #dc2626; }
        .progress-bar { height: 8px; background: #e2e8f0; border-radius: 4px; margin: 0.5rem 0; }
        .progress-fill { height: 8px; background: #0ea5e9; border-radius: 4px; }
        .period { font-size: 0.875rem; color: #475569; }
      </style>
    </head>
    <body>
      <h1>Week ${report.weekNumber} Status Report</h1>

      <h2>Period</h2>
      <p class="period">${report.weekStart} → ${report.weekEnd}</p>

      <h2>Project Progress</h2>
      <div class="progress-bar">
        <div class="progress-fill" style="width: ${report.progressPercentage}%"></div>
      </div>
      <p>${report.progressPercentage}% complete</p>

      <h2>Members</h2>
      ${report.membersAdded.length === 0
        ? '<p>No members.</p>'
        : '<ul>' + report.membersAdded.map((m: any) =>
            `<li>${m.displayName} (${m.email}) · ${m.role}</li>`
          ).join('') + '</ul>'
      }

      <h2>Tasks Completed</h2>
      ${report.tasksCompleted.length === 0
        ? '<p>No completed tasks.</p>'
        : '<ul>' + report.tasksCompleted.map((t: any) =>
            `<li>${t.title} — ${t.assignedTo} (${t.assignedEmail})</li>`
          ).join('') + '</ul>'
      }

      <h2>Tasks Overdue</h2>
      ${report.tasksOverdue.length === 0
        ? '<p>No overdue tasks.</p>'
        : '<ul>' + report.tasksOverdue.map((t: any) =>
            `<li class="overdue">${t.title} — due ${t.endDate} · ${t.assignedTo}</li>`
          ).join('') + '</ul>'
      }
    </body>
    </html>
  `;

  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.write(content);
    printWindow.document.close();
    printWindow.print();
  }
}