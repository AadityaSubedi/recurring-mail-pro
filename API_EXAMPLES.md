# Example API Implementation Guide

This document provides complete examples of how to implement the invoice generation API that works with the Invoice Scheduler extension.

## Requirements

Your API endpoint must:
1. Accept POST requests with invoice details
2. Return the invoice file as binary content
3. Set appropriate Content-Type header
4. Support authentication (optional)

## Example 1: Node.js + Express + PDFKit

```javascript
const express = require('express');
const PDFDocument = require('pdfkit');
const app = express();

app.use(express.json());

// Middleware for API key authentication
const authenticateAPIKey = (req, res, next) => {
  const apiKey = req.headers.authorization?.replace('Bearer ', '');
  
  if (!apiKey || apiKey !== process.env.API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  next();
};

app.post('/v1/invoices', authenticateAPIKey, (req, res) => {
  const { recipient, invoiceNumber, date, format } = req.body;
  
  if (format !== 'pdf') {
    return res.status(400).json({ error: 'Only PDF format supported' });
  }
  
  // Create PDF document
  const doc = new PDFDocument();
  
  // Set response headers
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="invoice_${invoiceNumber}.pdf"`);
  
  // Pipe PDF to response
  doc.pipe(res);
  
  // Add invoice content
  doc.fontSize(20).text('INVOICE', { align: 'center' });
  doc.moveDown();
  doc.fontSize(12);
  doc.text(`Invoice Number: ${invoiceNumber}`);
  doc.text(`Date: ${new Date(date).toLocaleDateString()}`);
  doc.text(`Bill To: ${recipient}`);
  doc.moveDown();
  
  // Add line items
  doc.text('Description                    Quantity    Price    Total');
  doc.text('─────────────────────────────────────────────────────────');
  doc.text('Professional Services          1           $500     $500');
  doc.text('Consulting                     2           $200     $400');
  doc.moveDown();
  doc.text('                                           TOTAL: $900', { align: 'right' });
  
  // Finalize PDF
  doc.end();
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Invoice API running on port ${PORT}`);
});
```

### Install Dependencies
```bash
npm install express pdfkit
```

### Run Server
```bash
export API_KEY="your-secret-api-key"
node server.js
```

## Example 2: Python + Flask + ReportLab

```python
from flask import Flask, request, send_file
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from io import BytesIO
import os
from datetime import datetime

app = Flask(__name__)

def authenticate(request):
    """Check API key from Authorization header"""
    auth_header = request.headers.get('Authorization', '')
    api_key = auth_header.replace('Bearer ', '')
    return api_key == os.environ.get('API_KEY')

@app.route('/v1/invoices', methods=['POST'])
def create_invoice():
    # Authenticate
    if not authenticate(request):
        return {'error': 'Unauthorized'}, 401
    
    # Get request data
    data = request.get_json()
    recipient = data.get('recipient')
    invoice_number = data.get('invoiceNumber')
    date = data.get('date')
    format_type = data.get('format', 'pdf')
    
    if format_type != 'pdf':
        return {'error': 'Only PDF format supported'}, 400
    
    # Create PDF in memory
    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter
    
    # Add invoice content
    c.setFont("Helvetica-Bold", 20)
    c.drawCentredString(width/2, height-50, "INVOICE")
    
    c.setFont("Helvetica", 12)
    y = height - 100
    c.drawString(50, y, f"Invoice Number: {invoice_number}")
    y -= 20
    c.drawString(50, y, f"Date: {datetime.fromisoformat(date).strftime('%B %d, %Y')}")
    y -= 20
    c.drawString(50, y, f"Bill To: {recipient}")
    y -= 40
    
    # Add line items
    c.drawString(50, y, "Description")
    c.drawString(300, y, "Quantity")
    c.drawString(400, y, "Price")
    c.drawString(500, y, "Total")
    y -= 20
    c.line(50, y, width-50, y)
    y -= 20
    
    c.drawString(50, y, "Professional Services")
    c.drawString(300, y, "1")
    c.drawString(400, y, "$500")
    c.drawString(500, y, "$500")
    y -= 20
    
    c.drawString(50, y, "Consulting")
    c.drawString(300, y, "2")
    c.drawString(400, y, "$200")
    c.drawString(500, y, "$400")
    y -= 40
    
    c.drawString(450, y, "TOTAL: $900")
    
    # Save PDF
    c.save()
    buffer.seek(0)
    
    return send_file(
        buffer,
        mimetype='application/pdf',
        as_attachment=True,
        download_name=f'invoice_{invoice_number}.pdf'
    )

if __name__ == '__main__':
    app.run(port=3000, debug=True)
```

### Install Dependencies
```bash
pip install flask reportlab
```

### Run Server
```bash
export API_KEY="your-secret-api-key"
python server.py
```

## Example 3: PHP + TCPDF

```php
<?php
require_once('tcpdf/tcpdf.php');

// Check API key
$headers = getallheaders();
$authHeader = $headers['Authorization'] ?? '';
$apiKey = str_replace('Bearer ', '', $authHeader);

if ($apiKey !== getenv('API_KEY')) {
    http_response_code(401);
    echo json_encode(['error' => 'Unauthorized']);
    exit;
}

// Get POST data
$data = json_decode(file_get_contents('php://input'), true);
$recipient = $data['recipient'];
$invoiceNumber = $data['invoiceNumber'];
$date = $data['date'];
$format = $data['format'] ?? 'pdf';

if ($format !== 'pdf') {
    http_response_code(400);
    echo json_encode(['error' => 'Only PDF format supported']);
    exit;
}

// Create PDF
$pdf = new TCPDF(PDF_PAGE_ORIENTATION, PDF_UNIT, PDF_PAGE_FORMAT, true, 'UTF-8', false);

// Set document information
$pdf->SetCreator('Invoice Scheduler');
$pdf->SetAuthor('Your Company');
$pdf->SetTitle('Invoice ' . $invoiceNumber);

// Remove default header/footer
$pdf->setPrintHeader(false);
$pdf->setPrintFooter(false);

// Add a page
$pdf->AddPage();

// Set font
$pdf->SetFont('helvetica', 'B', 20);
$pdf->Cell(0, 10, 'INVOICE', 0, 1, 'C');

$pdf->Ln(5);
$pdf->SetFont('helvetica', '', 12);

// Invoice details
$pdf->Cell(0, 6, 'Invoice Number: ' . $invoiceNumber, 0, 1);
$pdf->Cell(0, 6, 'Date: ' . date('F d, Y', strtotime($date)), 0, 1);
$pdf->Cell(0, 6, 'Bill To: ' . $recipient, 0, 1);

$pdf->Ln(10);

// Line items table
$html = '
<table border="1" cellpadding="5">
    <tr style="background-color: #f0f0f0;">
        <th width="50%">Description</th>
        <th width="15%">Quantity</th>
        <th width="15%">Price</th>
        <th width="20%">Total</th>
    </tr>
    <tr>
        <td>Professional Services</td>
        <td>1</td>
        <td>$500</td>
        <td>$500</td>
    </tr>
    <tr>
        <td>Consulting</td>
        <td>2</td>
        <td>$200</td>
        <td>$400</td>
    </tr>
    <tr>
        <td colspan="3" style="text-align: right;"><strong>TOTAL:</strong></td>
        <td><strong>$900</strong></td>
    </tr>
</table>
';

$pdf->writeHTML($html, true, false, true, false, '');

// Output PDF
$pdf->Output('invoice_' . $invoiceNumber . '.pdf', 'I');
?>
```

## Example 4: Using Excel Format (Node.js + ExcelJS)

```javascript
const express = require('express');
const ExcelJS = require('exceljs');
const app = express();

app.use(express.json());

app.post('/v1/invoices', async (req, res) => {
  const { recipient, invoiceNumber, date, format } = req.body;
  
  if (format !== 'xlsx') {
    return res.status(400).json({ error: 'Only Excel format supported' });
  }
  
  // Create workbook
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Invoice');
  
  // Add header
  worksheet.mergeCells('A1:D1');
  worksheet.getCell('A1').value = 'INVOICE';
  worksheet.getCell('A1').font = { size: 20, bold: true };
  worksheet.getCell('A1').alignment = { horizontal: 'center' };
  
  // Add invoice details
  worksheet.getCell('A3').value = `Invoice Number: ${invoiceNumber}`;
  worksheet.getCell('A4').value = `Date: ${new Date(date).toLocaleDateString()}`;
  worksheet.getCell('A5').value = `Bill To: ${recipient}`;
  
  // Add line items header
  worksheet.getCell('A7').value = 'Description';
  worksheet.getCell('B7').value = 'Quantity';
  worksheet.getCell('C7').value = 'Price';
  worksheet.getCell('D7').value = 'Total';
  
  // Style header row
  ['A7', 'B7', 'C7', 'D7'].forEach(cell => {
    worksheet.getCell(cell).font = { bold: true };
    worksheet.getCell(cell).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };
  });
  
  // Add line items
  worksheet.getCell('A8').value = 'Professional Services';
  worksheet.getCell('B8').value = 1;
  worksheet.getCell('C8').value = 500;
  worksheet.getCell('D8').value = 500;
  
  worksheet.getCell('A9').value = 'Consulting';
  worksheet.getCell('B9').value = 2;
  worksheet.getCell('C9').value = 200;
  worksheet.getCell('D9').value = 400;
  
  // Add total
  worksheet.getCell('C11').value = 'TOTAL:';
  worksheet.getCell('C11').font = { bold: true };
  worksheet.getCell('D11').value = 900;
  worksheet.getCell('D11').font = { bold: true };
  
  // Set column widths
  worksheet.getColumn('A').width = 30;
  worksheet.getColumn('B').width = 12;
  worksheet.getColumn('C').width = 12;
  worksheet.getColumn('D').width = 12;
  
  // Write to buffer
  const buffer = await workbook.xlsx.writeBuffer();
  
  // Send response
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="invoice_${invoiceNumber}.xlsx"`);
  res.send(buffer);
});

app.listen(3000, () => {
  console.log('Invoice API running on port 3000');
});
```

## Testing Your API

### Using curl

```bash
# Test API endpoint
curl -X POST http://localhost:3000/v1/invoices \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-secret-api-key" \
  -d '{
    "recipient": "client@example.com",
    "invoiceNumber": "2401123",
    "date": "2024-01-28T10:00:00.000Z",
    "format": "pdf"
  }' \
  --output test_invoice.pdf
```

### Using Postman

1. Create a new POST request
2. URL: `http://localhost:3000/v1/invoices`
3. Headers:
   - `Content-Type`: `application/json`
   - `Authorization`: `Bearer your-secret-api-key`
4. Body (raw JSON):
```json
{
  "recipient": "client@example.com",
  "invoiceNumber": "2401123",
  "date": "2024-01-28T10:00:00.000Z",
  "format": "pdf"
}
```
5. Send request and download the file

## Deployment

### Deploy to Heroku

```bash
# Initialize git repository
git init
git add .
git commit -m "Initial commit"

# Create Heroku app
heroku create your-invoice-api

# Set API key
heroku config:set API_KEY=your-secret-api-key

# Deploy
git push heroku master

# Your API will be available at:
# https://your-invoice-api.herokuapp.com/v1/invoices
```

### Deploy to AWS Lambda

Use AWS Lambda with API Gateway for serverless deployment. Consider using frameworks like:
- Serverless Framework
- AWS SAM (Serverless Application Model)
- Claudia.js

### Deploy to Google Cloud Run

```bash
# Build Docker image
docker build -t invoice-api .

# Push to Google Container Registry
docker tag invoice-api gcr.io/your-project/invoice-api
docker push gcr.io/your-project/invoice-api

# Deploy to Cloud Run
gcloud run deploy invoice-api \
  --image gcr.io/your-project/invoice-api \
  --platform managed \
  --set-env-vars API_KEY=your-secret-api-key
```

## Security Best Practices

1. **Always use HTTPS** in production
2. **Validate all inputs** to prevent injection attacks
3. **Rate limit** your API to prevent abuse
4. **Rotate API keys** regularly
5. **Log all requests** for audit purposes
6. **Use environment variables** for sensitive data
7. **Implement CORS** properly if needed
8. **Add request size limits** to prevent DoS attacks

## Error Handling

Always return appropriate HTTP status codes:
- 200: Success
- 400: Bad request (invalid parameters)
- 401: Unauthorized (invalid API key)
- 500: Internal server error

Example error response:
```json
{
  "error": "Invalid invoice format",
  "message": "Supported formats: pdf, xlsx, docx",
  "code": "INVALID_FORMAT"
}
```
