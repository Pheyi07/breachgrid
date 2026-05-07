import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export const generatePDFReport = async (reportData) => {
  // We'll create a hidden div, render the report into it, canvas it, and then remove it.
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = `
    <div style="width: 800px; padding: 40px; font-family: 'Courier New', Courier, monospace; background: #000; color: #fff; border: 2px solid #00f3ff; position: relative;">
      <h1 style="color: #00f3ff; border-bottom: 2px solid #00f3ff; padding-bottom: 10px; margin-bottom: 30px; text-transform: uppercase;">
        BREACHGRID // INCIDENT_ACTION_REPORT
      </h1>
      
      <div style="margin-bottom: 20px;">
        <strong style="color: #00f3ff;">TRAINEE ID:</strong> ${reportData.traineeName || 'CLASSIFIED'}
      </div>
      <div style="margin-bottom: 20px;">
        <strong style="color: #00f3ff;">SCENARIO:</strong> ${reportData.scenarioTitle}
      </div>
      <div style="margin-bottom: 20px;">
        <strong style="color: #00f3ff;">DATE:</strong> ${new Date().toLocaleString()}
      </div>
      
      <h2 style="color: #00f3ff; margin-top: 40px; border-bottom: 1px solid #333; padding-bottom: 10px;">ASSESSMENT METRICS</h2>
      <div style="margin-bottom: 10px;">
        <strong style="color: #aaa;">FINAL SCORE:</strong> 
        <span style="font-size: 24px; font-weight: bold; color: ${reportData.score === reportData.total ? '#22c55e' : '#ef4444'};">
          ${reportData.score} / ${reportData.total}
        </span>
      </div>
      <div style="margin-bottom: 30px;">
        <strong style="color: #aaa;">EVALUATION:</strong> ${reportData.label}
      </div>

      <h2 style="color: #00f3ff; margin-top: 40px; border-bottom: 1px solid #333; padding-bottom: 10px;">QUESTION BREAKDOWN</h2>
      ${reportData.questions.map((q, idx) => `
        <div style="margin-bottom: 15px; padding: 10px; border: 1px solid ${q.isCorrect ? '#22c55e40' : '#ef444440'}; background: ${q.isCorrect ? '#22c55e10' : '#ef444410'};">
          <p style="margin: 0 0 5px 0;"><strong>Q${idx + 1}:</strong> ${q.text}</p>
          <p style="margin: 0; font-size: 12px; color: ${q.isCorrect ? '#22c55e' : '#ef4444'};">
            RESULT: ${q.isCorrect ? 'CORRECT' : 'FAILED'} (Selected: ${q.userAnswer || 'Skipped'})
          </p>
        </div>
      `).join('')}
      
      <div style="margin-top: 50px; text-align: center; color: #555; font-size: 10px;">
        CONFIDENTIAL // AUTHORIZED PERSONNEL ONLY
      </div>
    </div>
  `;
  
  // Temporarily append to body to render
  tempDiv.style.position = 'absolute';
  tempDiv.style.left = '-9999px';
  document.body.appendChild(tempDiv);
  
  try {
    const canvas = await html2canvas(tempDiv.firstElementChild, {
      backgroundColor: '#000000',
      scale: 2
    });
    
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'px',
      format: [canvas.width / 2, canvas.height / 2] // Adjust for scale
    });
    
    pdf.addImage(imgData, 'PNG', 0, 0, canvas.width / 2, canvas.height / 2);
    pdf.save(`BreachGrid_Report_${reportData.scenarioTitle.replace(/\s+/g, '_')}.pdf`);
  } catch (err) {
    console.error('PDF Generation failed', err);
  } finally {
    document.body.removeChild(tempDiv);
  }
};
