"""
Email Service for sending test reports and notifications
"""

import smtplib
from email.mime.text import MimeText
from email.mime.multipart import MimeMultipart
from email.mime.base import MimeBase
from email import encoders
import os
from datetime import datetime

class EmailService:
    def __init__(self):
        # Configure your email settings here
        self.smtp_server = "smtp.gmail.com"
        self.smtp_port = 587
        self.email_address = "your-lab-email@gmail.com"  # Replace with actual email
        self.email_password = "your-app-password"  # Replace with app password
    
    def send_test_report_email(self, patient_email, patient_name, test_result):
        """Send test report via email to patient"""
        try:
            # Create message
            msg = MimeMultipart()
            msg['From'] = self.email_address
            msg['To'] = patient_email
            msg['Subject'] = f"Test Report - {test_result['testName']}"
            
            # Email body
            body = f"""
Dear {patient_name},

Your test results are now available. Please find the details below:

Test Information:
- Test Name: {test_result['testName']}
- Lab: {test_result['labName']}
- Test Date: {datetime.fromisoformat(test_result['date']).strftime('%B %d, %Y')}
- Report ID: {test_result['id']}

Test Results:
{test_result['results']}

Clinical Interpretation:
{test_result['interpretation']}

{f"Additional Notes: {test_result['additionalNotes']}" if test_result.get('additionalNotes') else ""}

Please log into your patient portal to view the complete report and download the PDF version.

Portal Access: [Your Portal URL]

If you have any questions about your results, please contact your healthcare provider.

Best regards,
{test_result['labName']}
Healthcare Team

---
This is an automated message. Please do not reply to this email.
            """
            
            msg.attach(MimeText(body, 'plain'))
            
            # Connect to server and send email
            server = smtplib.SMTP(self.smtp_server, self.smtp_port)
            server.starttls()
            server.login(self.email_address, self.email_password)
            text = msg.as_string()
            server.sendmail(self.email_address, patient_email, text)
            server.quit()
            
            return True
            
        except Exception as e:
            print(f"Error sending email: {e}")
            return False
    
    def send_password_reset_email(self, user_email, user_name, reset_token):
        """Send password reset email"""
        try:
            msg = MimeMultipart()
            msg['From'] = self.email_address
            msg['To'] = user_email
            msg['Subject'] = "Password Reset Request - FHIR Pathology System"
            
            body = f"""
Dear {user_name},

You have requested to reset your password for the FHIR Pathology Information System.

Your password reset details:
- Reset Token: {reset_token}
- This token is valid for 24 hours

Please use this token to reset your password in the system.

If you did not request this password reset, please ignore this email.

Best regards,
FHIR Pathology System Team

---
This is an automated message. Please do not reply to this email.
            """
            
            msg.attach(MimeText(body, 'plain'))
            
            server = smtplib.SMTP(self.smtp_server, self.smtp_port)
            server.starttls()
            server.login(self.email_address, self.email_password)
            text = msg.as_string()
            server.sendmail(self.email_address, user_email, text)
            server.quit()
            
            return True
            
        except Exception as e:
            print(f"Error sending password reset email: {e}")
            return False

# Example usage
if __name__ == "__main__":
    email_service = EmailService()
    
    # Test sending report email
    test_result = {
        'id': 'test-123',
        'testName': 'Complete Blood Count',
        'labName': 'City Diagnostics Center',
        'date': '2024-01-15T10:30:00',
        'results': 'All values within normal range',
        'interpretation': 'Normal - No abnormalities detected',
        'additionalNotes': 'Continue regular checkups'
    }
    
    success = email_service.send_test_report_email(
        "patient@example.com", 
        "John Doe", 
        test_result
    )
    
    if success:
        print("Email sent successfully!")
    else:
        print("Failed to send email")
