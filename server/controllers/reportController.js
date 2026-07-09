import Task from '../models/Task.js';
import Team from '../models/Team.js';
import XLSX from 'xlsx';
import PDFDocument from 'pdfkit';

// Helper to filter tasks based on report parameters
const getFilteredTasksReportData = async (req) => {
  const { startDate, endDate, priority, status, teamId } = req.query;

  const query = {};

  // Role restriction (Members can only report on their own tasks)
  if (req.user.role === 'Team Member') {
    query.$or = [
      { assignedUsers: req.user._id },
      { createdBy: req.user._id }
    ];
  }

  if (priority) {
    query.priority = priority;
  }

  if (status) {
    query.status = status;
  }

  // Date range filter based on dueDate
  if (startDate || endDate) {
    query.dueDate = {};
    if (startDate) {
      query.dueDate.$gte = new Date(new Date(startDate).setHours(0, 0, 0, 0));
    }
    if (endDate) {
      query.dueDate.$lte = new Date(new Date(endDate).setHours(23, 59, 59, 999));
    }
  }

  // Filter tasks assigned to users of a specific team
  if (teamId) {
    const team = await Team.findById(teamId);
    if (team) {
      const teamUserIds = [team.leader, ...team.members];
      query.assignedUsers = { $in: teamUserIds };
    }
  }

  const tasks = await Task.find(query)
    .populate('assignedUsers', 'username email')
    .populate('createdBy', 'username email')
    .sort({ dueDate: 1 });

  return tasks;
};

// @desc    Export tasks to Excel
// @route   GET /api/reports/excel
// @access  Private
export const exportToExcel = async (req, res) => {
  try {
    const tasks = await getFilteredTasksReportData(req);

    const formattedData = tasks.map((task) => ({
      'Task Name': task.title,
      'Description': task.description || '',
      'Assigned Users': task.assignedUsers.map((u) => u.username).join(', '),
      'Priority': task.priority,
      'Status': task.status,
      'Due Date': task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '',
      'Progress (%)': task.progress,
      'Completion Date': task.completionDate ? new Date(task.completionDate).toLocaleDateString() : 'N/A',
      'Created By': task.createdBy ? task.createdBy.username : '',
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(formattedData);

    // Apply auto column width fitting
    const colWidths = Object.keys(formattedData[0] || {}).map((key) => {
      const maxLength = Math.max(
        key.length,
        ...formattedData.map((row) => (row[key] ? row[key].toString().length : 0))
      );
      return { wch: maxLength + 2 };
    });
    ws['!cols'] = colWidths;

    XLSX.utils.book_append_sheet(wb, ws, 'Tasks Report');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=tasks_report.xlsx');
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Export tasks to CSV
// @route   GET /api/reports/csv
// @access  Private
export const exportToCsv = async (req, res) => {
  try {
    const tasks = await getFilteredTasksReportData(req);

    const formattedData = tasks.map((task) => ({
      'Task Name': task.title,
      'Description': task.description || '',
      'Assigned Users': task.assignedUsers.map((u) => u.username).join(', '),
      'Priority': task.priority,
      'Status': task.status,
      'Due Date': task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '',
      'Progress (%)': task.progress,
      'Completion Date': task.completionDate ? new Date(task.completionDate).toLocaleDateString() : 'N/A',
      'Created By': task.createdBy ? task.createdBy.username : '',
    }));

    const ws = XLSX.utils.json_to_sheet(formattedData);
    const csvContent = XLSX.utils.sheet_to_csv(ws);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=tasks_report.csv');
    res.send(csvContent);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Export tasks to PDF
// @route   GET /api/reports/pdf
// @access  Private
export const exportToPdf = async (req, res) => {
  try {
    const tasks = await getFilteredTasksReportData(req);

    const doc = new PDFDocument({ margin: 30, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=tasks_report.pdf');

    doc.pipe(res);

    // Header
    doc.fillColor('#1e293b').fontSize(22).text('Task Management System Report', { align: 'center' });
    doc.fontSize(10).fillColor('#64748b').text(`Generated on: ${new Date().toLocaleString()}`, { align: 'center' });
    doc.moveDown(2);

    // Table Header
    doc.fillColor('#f8fafc');
    doc.rect(30, doc.y, 535, 25).fill();
    doc.fillColor('#0f172a').fontSize(10);
    
    const yHeader = doc.y + 7;
    doc.text('Task Name', 35, yHeader, { width: 120, lineBreak: false });
    doc.text('Assignees', 160, yHeader, { width: 100, lineBreak: false });
    doc.text('Priority', 270, yHeader, { width: 60, lineBreak: false });
    doc.text('Status', 340, yHeader, { width: 70, lineBreak: false });
    doc.text('Due Date', 420, yHeader, { width: 70, lineBreak: false });
    doc.text('Progress', 500, yHeader, { width: 60, lineBreak: false });

    doc.moveDown(2.5);

    // Table Body
    tasks.forEach((task) => {
      // Check if page height exceeded, add new page if needed
      if (doc.y > doc.page.height - 80) {
        doc.addPage();
        
        // Redraw Header on new page
        doc.fillColor('#f8fafc');
        doc.rect(30, 30, 535, 25).fill();
        doc.fillColor('#0f172a').fontSize(10);
        const yHeadNew = 37;
        doc.text('Task Name', 35, yHeadNew, { width: 120, lineBreak: false });
        doc.text('Assignees', 160, yHeadNew, { width: 100, lineBreak: false });
        doc.text('Priority', 270, yHeadNew, { width: 60, lineBreak: false });
        doc.text('Status', 340, yHeadNew, { width: 70, lineBreak: false });
        doc.text('Due Date', 420, yHeadNew, { width: 70, lineBreak: false });
        doc.text('Progress', 500, yHeadNew, { width: 60, lineBreak: false });
        doc.y = 65;
      }

      const y = doc.y;
      doc.fillColor('#334155');
      
      const assigneesStr = task.assignedUsers.map((u) => u.username).join(', ') || 'Unassigned';
      const formattedDate = task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'N/A';

      doc.text(task.title, 35, y + 5, { width: 120, lineBreak: true });
      doc.text(assigneesStr, 160, y + 5, { width: 100, lineBreak: true });
      doc.text(task.priority, 270, y + 5, { width: 60, lineBreak: false });
      doc.text(task.status, 340, y + 5, { width: 70, lineBreak: false });
      doc.text(formattedDate, 420, y + 5, { width: 70, lineBreak: false });
      doc.text(`${task.progress}%`, 500, y + 5, { width: 60, lineBreak: false });

      // Draw horizontal line separator
      doc.moveDown(1.5);
      const lineY = doc.y;
      doc.strokeColor('#e2e8f0').lineWidth(0.5).moveTo(30, lineY).lineTo(565, lineY).stroke();
      doc.moveDown(0.5);
    });

    doc.end();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
