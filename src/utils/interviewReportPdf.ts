import {generatePDF} from 'react-native-html-to-pdf';
import {Platform, Alert, PermissionsAndroid} from 'react-native';
import Share from 'react-native-share';
import RNFS from 'react-native-fs';
import FileViewer from 'react-native-file-viewer';
import ReactNativeBlobUtil from 'react-native-blob-util';
import {InterviewReportQuestion} from '../types';

interface ReportData {
  userName: string;
  email: string;
  domain: string;
  technology: string;
  level: string;
  interviewType: string;
  date: string;
  overallScore: number;
  questionsAnswered: number;
  totalQuestions: number;
  totalTimeTaken: string;
  questionsSkipped: number;
  questions: InterviewReportQuestion[];
}

const formatTime = (seconds: string | number): string => {
  const totalSeconds = typeof seconds === 'string' ? parseInt(seconds, 10) : seconds;
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins} minutes and ${secs} seconds`;
};

const formatTimeShort = (time: string): string => {
  // If it's already formatted like "00:02", convert to mm:ss
  if (time.includes(':')) {
    return time;
  }
  return time;
};

const getScoreColor = (score: number): string => {
  if (score >= 70) return '#4CAF50';
  if (score >= 50) return '#FF9800';
  return '#F44336';
};

const getStatusText = (question: InterviewReportQuestion): string => {
  if (question.skipped) return 'Skipped';
  if (question.unanswered) return 'Not Answered';
  if (question.answered && question.similarityScore > 0) return 'Answered';
  return 'Not Answered';
};

const generateReportHTML = (data: ReportData): string => {
  const scoreColor = getScoreColor(data.overallScore);
  const questionsCorrect = data.questions.filter(q => q.similarityScore >= 50).length;
  
  const questionsHTML = data.questions.map((q, index) => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center;">${index + 1}</td>
      <td style="padding: 12px; border-bottom: 1px solid #eee; max-width: 300px;">${q.realquestion}</td>
      <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center; color: ${q.userAnswer ? '#333' : '#F44336'};">${q.userAnswer || 'Not Answered'}</td>
      <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center; color: ${q.correct_answer ? '#333' : '#999'};">${q.correct_answer || 'N/A'}</td>
      <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center; color: ${q.skipped || q.unanswered ? '#F44336' : '#4CAF50'};">${getStatusText(q)}</td>
      <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center; color: ${getScoreColor(q.similarityScore)}; font-weight: bold;">${q.similarityScore}</td>
      <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center;">${formatTimeShort(q.timeTaken)}</td>
    </tr>
  `).join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Summary Report</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: Arial, sans-serif;
      color: #333;
      line-height: 1.5;
      background: white;
      padding: 20px;
    }
    .container {
      max-width: 900px;
      margin: 0 auto;
      background: white;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 15px;
      border-bottom: 1px solid #eee;
      margin-bottom: 20px;
    }
    .logo {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .logo-icon {
      width: 30px;
      height: 30px;
      background: linear-gradient(135deg, #E53935, #FF5722);
      border-radius: 4px;
    }
    .logo-text {
      font-size: 18px;
      font-weight: bold;
      color: #333;
    }
    .logo-text span {
      color: #E53935;
    }
    .report-title {
      font-size: 10px;
      color: #666;
      text-align: right;
    }
    .page-title {
      font-size: 22px;
      font-weight: bold;
      color: #333;
      margin-bottom: 20px;
    }
    .info-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      margin-bottom: 20px;
    }
    .info-item {
      font-size: 12px;
    }
    .info-label {
      font-weight: bold;
      color: #333;
    }
    .info-value {
      color: #555;
    }
    .summary-box {
      background: #f9f9f9;
      border: 1px solid #eee;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 25px;
    }
    .summary-row {
      display: flex;
      margin-bottom: 12px;
    }
    .summary-row:last-child {
      margin-bottom: 0;
    }
    .summary-label {
      font-size: 16px;
      color: #333;
      min-width: 180px;
    }
    .summary-value {
      font-size: 16px;
      font-weight: bold;
    }
    .summary-value.score {
      color: ${scoreColor};
    }
    .summary-value.correct {
      color: #F44336;
    }
    .summary-value.time {
      color: #F44336;
    }
    .summary-description {
      font-size: 13px;
      color: #666;
      margin-top: 4px;
    }
    .chart-title {
      font-size: 16px;
      font-weight: bold;
      color: #333;
      margin-bottom: 15px;
    }
    .table-container {
      overflow-x: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11px;
    }
    th {
      background: #f5f5f5;
      padding: 12px 8px;
      text-align: center;
      font-weight: bold;
      color: #333;
      border-bottom: 2px solid #ddd;
    }
    td {
      padding: 10px 8px;
      border-bottom: 1px solid #eee;
      vertical-align: top;
    }
    .question-col {
      max-width: 250px;
      text-align: left;
    }
    .answer-col {
      max-width: 150px;
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- Header -->
    <div class="header">
      <div class="logo">
        <div class="logo-icon"></div>
        <div class="logo-text">interview<span>axis</span></div>
      </div>
      <div class="report-title">Summary Report</div>
    </div>

    <!-- Title -->
    <h1 class="page-title">Detailed Report</h1>

    <!-- Info Grid -->
    <div class="info-grid">
      <div class="info-item">
        <span class="info-label">Name:</span> <span class="info-value">${data.userName}</span>
      </div>
      <div class="info-item">
        <span class="info-label">Domain:</span> <span class="info-value">${data.domain}</span>
      </div>
      <div class="info-item">
        <span class="info-label">Technology:</span> <span class="info-value">${data.technology}</span>
      </div>
      <div class="info-item">
        <span class="info-label">Email:</span> <span class="info-value">${data.email}</span>
      </div>
      <div class="info-item">
        <span class="info-label">Interview type:</span> <span class="info-value">${data.interviewType}</span>
      </div>
      <div class="info-item"></div>
      <div class="info-item">
        <span class="info-label">Level:</span> <span class="info-value">${data.level}</span>
      </div>
      <div class="info-item">
        <span class="info-label">Date:</span> <span class="info-value">${data.date}</span>
      </div>
    </div>

    <!-- Summary Box -->
    <div class="summary-box">
      <div class="summary-row">
        <div class="summary-label">Overall score:</div>
        <div class="summary-value score">${data.overallScore.toFixed(2)}%</div>
      </div>
      <div class="summary-description">
        You attempted ${data.totalQuestions} Questions. You answered ${questionsCorrect} of the ${data.totalQuestions} questions correctly resulting in an overall score of ${data.overallScore.toFixed(2)}%
      </div>
      
      <div style="margin-top: 15px;"></div>
      
      <div class="summary-row">
        <div class="summary-label">Questions:</div>
        <div class="summary-value correct">${questionsCorrect} correct</div>
      </div>
      <div class="summary-description">
        You answered ${questionsCorrect} of the possible ${data.totalQuestions} questions correctly.
      </div>
      
      <div style="margin-top: 15px;"></div>
      
      <div class="summary-row">
        <div class="summary-label">Completion Time:</div>
        <div class="summary-value time">${data.totalTimeTaken}</div>
      </div>
      <div class="summary-description">
        You took ${data.totalTimeTaken} to complete.
      </div>
    </div>

    <!-- Questions Table -->
    <h2 class="chart-title">Summary Statistics by Chart</h2>
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th style="width: 60px;">Question No.</th>
            <th class="question-col">Question</th>
            <th class="answer-col">User Answer</th>
            <th class="answer-col">Feedback</th>
            <th style="width: 80px;">Status</th>
            <th style="width: 60px;">Score</th>
            <th style="width: 70px;">Time Taken</th>
          </tr>
        </thead>
        <tbody>
          ${questionsHTML}
        </tbody>
      </table>
    </div>
  </div>
</body>
</html>
  `;
};

export const downloadInterviewReportPDF = async (
  reportData: ReportData,
): Promise<{success: boolean; filePath?: string; error?: string}> => {
  try {
    const htmlContent = generateReportHTML(reportData);
    const fileName = `Interview_Report_${reportData.userName.replace(/\s+/g, '_')}_${reportData.date.replace(/\s+/g, '_')}`;

    const options = {
      html: htmlContent,
      fileName: fileName,
      directory: Platform.OS === 'ios' ? 'Documents' : 'Documents',
      base64: false,
    };

    // Generate PDF
    const file = await generatePDF(options);

    // Check if file was generated successfully
    if (!file || !file.filePath) {
      throw new Error('Failed to generate PDF file');
    }

    // For Android, save directly to Downloads folder and open for preview
    if (Platform.OS === 'android') {
      const toFileUri = (p: string) =>
        p.startsWith('file://') ? p : `file://${p}`;

      try {
        const exists = await RNFS.exists(file.filePath);
        if (!exists) throw new Error('Generated PDF file does not exist');

        const destPath = `${ReactNativeBlobUtil.fs.dirs.DownloadDir}/${fileName}.pdf`;

        // Read source as base64 and write to Downloads
        const base64 = await ReactNativeBlobUtil.fs.readFile(file.filePath, 'base64');
        await ReactNativeBlobUtil.fs.writeFile(destPath, base64, 'base64');

        Alert.alert(
          'Downloaded ✅',
          `Saved to Downloads:\n${fileName}.pdf`,
          [
            {
              text: 'Open',
              onPress: async () => {
                try {
                  await FileViewer.open(toFileUri(destPath), {
                    showOpenWithDialog: true,
                    displayName: `${fileName}.pdf`,
                  });
                } catch {
                  Alert.alert('No PDF viewer found', 'Please install a PDF viewer app.');
                }
              },
            },
            { text: 'OK' },
          ],
        );

        return { success: true, filePath: destPath };
      } catch (androidError: any) {
        try {
          const toFileUri = (p: string) => p.startsWith('file://') ? p : `file://${p}`;
          await Share.open({
            url: toFileUri(file.filePath),
            type: 'application/pdf',
            title: 'Save Interview Report',
            failOnCancel: false,
          });
          return { success: true, filePath: file.filePath };
        } catch (shareErr: any) {
          if (shareErr?.message?.includes('User did not share') || shareErr?.message?.includes('User cancelled')) {
            return { success: true, filePath: file.filePath };
          }
          return { success: false, error: shareErr.message };
        }
      }
    }

    // For iOS, use Share sheet as before
    try {
      const shareUrl = file.filePath;

      await Share.open({
        url: shareUrl,
        type: 'application/pdf',
        title: 'Save Interview Report',
        subject: `Interview Report - ${reportData.userName} - ${reportData.date}`,
        failOnCancel: false,
      });

      return {
        success: true,
        filePath: file.filePath,
      };
    } catch (shareError: any) {

      // If user just cancelled, don't show error
      if (
        shareError.message &&
        (shareError.message.includes('User did not share') ||
          shareError.message.includes('User cancelled'))
      ) {
        return {
          success: true,
          filePath: file.filePath,
        };
      }

      // Show the file path to user
      Alert.alert(
        'PDF Generated',
        `Your interview report has been saved to:\n${file.filePath}\n\nYou can find it in your Files app.`,
        [{text: 'OK'}],
      );

      return {
        success: true,
        filePath: file.filePath,
      };
    }
  } catch (error) {

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to generate PDF',
    };
  }
};
