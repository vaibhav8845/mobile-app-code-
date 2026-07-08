import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import * as nodemailer from 'nodemailer'
import type { Transporter } from 'nodemailer'

type ApplicationEmailAction =
  | 'RESUME_VIEWED'
  | 'UNDER_REVIEW'
  | 'SHORTLISTED'
  | 'ON_HOLD'
  | 'INTERVIEW_SCHEDULED'
  | 'REJECTED'
  | 'WITHDRAWN'
  | 'OFFER_EXTENDED'

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name)
  private transporter: Transporter | null = null
  private readonly from: string
  private readonly fromName: string

  constructor(private readonly config: ConfigService) {
    const host = config.get<string>('SMTP_HOST')
    const user = config.get<string>('SMTP_USER')
    const pass = config.get<string>('SMTP_PASS')
    this.from = config.get<string>('EMAIL_FROM', 'noreply@interviewaxis.com')
    this.fromName = config.get<string>('EMAIL_FROM_NAME', 'Interview Axis')

    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port: config.get<number>('SMTP_PORT', 465),
        secure: config.get<string>('SMTP_SECURE', 'true') === 'true',
        auth: { user, pass },
        tls: { rejectUnauthorized: false },
      })
      this.logger.log(`Email service initialized with SMTP host: ${host}`)
    } else {
      this.logger.warn('SMTP not configured — emails will only be logged')
    }
  }

  async send(options: {
    to: string
    subject: string
    html: string
    text?: string
  }): Promise<void> {
    if (!this.transporter) {
      this.logger.warn(`[EMAIL SKIP] To: ${options.to} | Subject: ${options.subject}`)
      return
    }
    try {
      await this.transporter.sendMail({
        from: `"${this.fromName}" <${this.from}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      })
      this.logger.log(`Email sent to ${options.to}: ${options.subject}`)
    } catch (err: any) {
      this.logger.error(`Failed to send email to ${options.to}: ${err.message}`)
      throw err
    }
  }

  private buildEmailLayout(title: string, preheader: string, body: string) {
    return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 20px">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08)">
        <tr><td style="background:#0f172a;padding:28px 40px;text-align:center">
          <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700">Interview Axis</h1>
        </td></tr>
        <tr><td style="padding:40px">
          <p style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}</p>
          <h2 style="margin:0 0 12px;color:#1a1a2e;font-size:20px">${title}</h2>
          ${body}
        </td></tr>
        <tr><td style="background:#f9f9f9;padding:20px 40px;text-align:center">
          <p style="margin:0;color:#aaa;font-size:12px">&copy; ${new Date().getFullYear()} Interview Axis. All rights reserved.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
  }

  async sendApplicationActionEmail(options: {
    email: string
    recipientName?: string | null
    companyName?: string | null
    opportunityTitle: string
    action: ApplicationEmailAction
    actorName?: string | null
  }): Promise<void> {
    const recipientName = options.recipientName?.trim() || 'there'
    const companyName = options.companyName?.trim() || 'the hiring team'
    const actorName = options.actorName?.trim() || ''

    const config: Record<ApplicationEmailAction, { subject: string; title: string; body: string; text: string }> = {
      RESUME_VIEWED: {
        subject: `${companyName} viewed your resume`,
        title: 'Your resume was viewed',
        body: `
          <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Hi ${recipientName},</p>
          <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6"><strong>${actorName || companyName}</strong>${actorName ? ` from <strong>${companyName}</strong>` : ''} has viewed your resume for the role <strong>${options.opportunityTitle}</strong>.</p>
          <p style="margin:0;color:#666;font-size:14px;line-height:1.6">This is a positive sign that your application is receiving attention. Keep your profile updated and watch for the next step in your application journey.</p>
        `,
        text: `Hi ${recipientName}, ${actorName || companyName}${actorName ? ` from ${companyName}` : ''} has viewed your resume for the role ${options.opportunityTitle}.`,
      },
      UNDER_REVIEW: {
        subject: `Your application for ${options.opportunityTitle} is under review`,
        title: 'Application under review',
        body: `
          <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Hi ${recipientName},</p>
          <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Your application for <strong>${options.opportunityTitle}</strong> at <strong>${companyName}</strong> is now under review.</p>
          <p style="margin:0;color:#666;font-size:14px;line-height:1.6">The employer is currently evaluating your profile and resume. Please keep an eye on your dashboard for further updates.</p>
        `,
        text: `Hi ${recipientName}, your application for ${options.opportunityTitle} at ${companyName} is now under review.`,
      },
      SHORTLISTED: {
        subject: `You have been shortlisted for ${options.opportunityTitle}`,
        title: 'You have been shortlisted',
        body: `
          <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Hi ${recipientName},</p>
          <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Congratulations. You have been <strong>shortlisted</strong> for <strong>${options.opportunityTitle}</strong> at <strong>${companyName}</strong>.</p>
          <p style="margin:0;color:#666;font-size:14px;line-height:1.6">Your application has moved to the next stage. Stay alert for interview scheduling or additional instructions from the employer.</p>
        `,
        text: `Hi ${recipientName}, congratulations. You have been shortlisted for ${options.opportunityTitle} at ${companyName}.`,
      },
      ON_HOLD: {
        subject: `Your application for ${options.opportunityTitle} is on hold`,
        title: 'Application on hold',
        body: `
          <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Hi ${recipientName},</p>
          <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Your application for <strong>${options.opportunityTitle}</strong> at <strong>${companyName}</strong> has been placed on hold for now.</p>
          <p style="margin:0;color:#666;font-size:14px;line-height:1.6">This does not necessarily mean a rejection. The employer may resume evaluation later, and we will notify you if there is a new update.</p>
        `,
        text: `Hi ${recipientName}, your application for ${options.opportunityTitle} at ${companyName} is currently on hold.`,
      },
      INTERVIEW_SCHEDULED: {
        subject: `Interview scheduled for ${options.opportunityTitle}`,
        title: 'Interview scheduled',
        body: `
          <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Hi ${recipientName},</p>
          <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Your interview for <strong>${options.opportunityTitle}</strong> at <strong>${companyName}</strong> has been scheduled.</p>
          <p style="margin:0;color:#666;font-size:14px;line-height:1.6">Please check your Interview Axis dashboard for the interview date, time, meeting link, and next instructions.</p>
        `,
        text: `Hi ${recipientName}, your interview for ${options.opportunityTitle} at ${companyName} has been scheduled. Please check your Interview Axis dashboard for details.`,
      },
      REJECTED: {
        subject: `Update on your application for ${options.opportunityTitle}`,
        title: 'Application update',
        body: `
          <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Hi ${recipientName},</p>
          <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Your application for <strong>${options.opportunityTitle}</strong> at <strong>${companyName}</strong> was not selected at this stage.</p>
          <p style="margin:0;color:#666;font-size:14px;line-height:1.6">Thank you for your interest. Keep your profile updated and continue applying to relevant opportunities on Interview Axis.</p>
        `,
        text: `Hi ${recipientName}, your application for ${options.opportunityTitle} at ${companyName} was not selected at this stage.`,
      },
      WITHDRAWN: {
        subject: `Application withdrawn for ${options.opportunityTitle}`,
        title: 'Application withdrawn',
        body: `
          <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Hi ${recipientName},</p>
          <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Your application for <strong>${options.opportunityTitle}</strong> at <strong>${companyName}</strong> has been marked as withdrawn.</p>
          <p style="margin:0;color:#666;font-size:14px;line-height:1.6">If this was not intentional, you can explore similar roles and submit a new application if available.</p>
        `,
        text: `Hi ${recipientName}, your application for ${options.opportunityTitle} at ${companyName} has been withdrawn.`,
      },
      OFFER_EXTENDED: {
        subject: `Offer update for ${options.opportunityTitle}`,
        title: 'Offer update',
        body: `
          <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Hi ${recipientName},</p>
          <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">An offer has been extended to you for <strong>${options.opportunityTitle}</strong> at <strong>${companyName}</strong>.</p>
          <p style="margin:0;color:#666;font-size:14px;line-height:1.6">Please check your Interview Axis dashboard for the offer details and next steps.</p>
        `,
        text: `Hi ${recipientName}, an offer has been extended to you for ${options.opportunityTitle} at ${companyName}. Please check your Interview Axis dashboard for details.`,
      },
    }

    const selected = config[options.action]

    await this.send({
      to: options.email,
      subject: selected.subject,
      html: this.buildEmailLayout(selected.title, selected.subject, selected.body),
      text: selected.text,
    })
  }

  async sendProfileViewedEmail(options: {
    email: string
    recipientName?: string | null
    companyName?: string | null
    viewerName?: string | null
  }): Promise<void> {
    const recipientName = options.recipientName?.trim() || 'there'
    const companyName = options.companyName?.trim() || 'An employer'
    const viewerName = options.viewerName?.trim() || ''
    const subject = 'Employer viewed your profile'
    const body = `
      <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Hi ${recipientName},</p>
      <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6"><strong>${viewerName || companyName}</strong>${viewerName ? ` from <strong>${companyName}</strong>` : ''} viewed your profile on Interview Axis.</p>
      <p style="margin:0;color:#666;font-size:14px;line-height:1.6">Your profile is getting attention in employer search. Keep your resume, skills, and project details updated so you are ready for the next step.</p>
    `

    await this.send({
      to: options.email,
      subject,
      html: this.buildEmailLayout('Employer viewed your profile', subject, body),
      text: `Hi ${recipientName}, ${viewerName || companyName}${viewerName ? ` from ${companyName}` : ''} viewed your profile on Interview Axis.`,
    })
  }

  async sendResumeViewedEmail(options: {
    email: string
    recipientName?: string | null
    companyName?: string | null
    viewerName?: string | null
  }): Promise<void> {
    const recipientName = options.recipientName?.trim() || 'there'
    const companyName = options.companyName?.trim() || 'An employer'
    const viewerName = options.viewerName?.trim() || ''
    const subject = 'Employer viewed your resume'
    const body = `
      <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Hi ${recipientName},</p>
      <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6"><strong>${viewerName || companyName}</strong>${viewerName ? ` from <strong>${companyName}</strong>` : ''} viewed your resume on Interview Axis.</p>
      <p style="margin:0;color:#666;font-size:14px;line-height:1.6">Your resume is being noticed by employers. Keep your resume and profile updated so you are ready for outreach, shortlisting, and interviews.</p>
    `

    await this.send({
      to: options.email,
      subject,
      html: this.buildEmailLayout('Employer viewed your resume', subject, body),
      text: `Hi ${recipientName}, ${viewerName || companyName}${viewerName ? ` from ${companyName}` : ''} viewed your resume on Interview Axis.`,
    })
  }

  async sendLearningCertificateEmail(options: {
    email: string
    recipientName?: string | null
    courseTitle: string
    providerName?: string | null
    category?: string | null
    issueDate?: string | null
    credentialId?: string | null
    certificateUrl?: string | null
  }): Promise<void> {
    const recipientName = options.recipientName?.trim() || 'there'
    const providerName = options.providerName?.trim() || 'Interview Axis'
    const category = options.category?.trim() || 'Learning'
    const issueDate = options.issueDate?.trim() || new Date().toLocaleDateString('en-IN')
    const credentialId = options.credentialId?.trim() || 'Available in your dashboard'
    const certificateUrl = options.certificateUrl?.trim() || ''
    const actionBlock = certificateUrl
      ? `
        <div style="margin:24px 0;text-align:center">
          <a href="${certificateUrl}" style="display:inline-block;background:#C41E3A;color:#ffffff;padding:14px 30px;border-radius:8px;text-decoration:none;font-weight:700;font-size:15px">View Certificate Details</a>
        </div>
      `
      : ''

    const body = `
      <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Hi ${recipientName},</p>
      <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Congratulations. Your learning certificate for <strong>${options.courseTitle}</strong> has been issued successfully.</p>
      <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px">
        <tr><td style="padding:18px 20px">
          <p style="margin:0 0 8px;color:#111827;font-size:16px;font-weight:700">${options.courseTitle}</p>
          <p style="margin:0 0 6px;color:#4b5563;font-size:14px"><strong>Issued by:</strong> ${providerName}</p>
          <p style="margin:0 0 6px;color:#4b5563;font-size:14px"><strong>Category:</strong> ${category}</p>
          <p style="margin:0 0 6px;color:#4b5563;font-size:14px"><strong>Issue date:</strong> ${issueDate}</p>
          <p style="margin:0;color:#4b5563;font-size:14px"><strong>Credential ID:</strong> ${credentialId}</p>
        </td></tr>
      </table>
      ${actionBlock}
      <p style="margin:0;color:#666;font-size:14px;line-height:1.6">Keep learning and continue building your profile. Employers can notice the certifications you earn on Interview Axis.</p>
    `

    await this.send({
      to: options.email,
      subject: `Your certificate for ${options.courseTitle} is ready`,
      html: this.buildEmailLayout('Learning certificate issued', `Your certificate for ${options.courseTitle} is ready`, body),
      text: `Hi ${recipientName}, your learning certificate for ${options.courseTitle} has been issued by ${providerName}. Credential ID: ${credentialId}.${certificateUrl ? ` View details: ${certificateUrl}` : ''}`,
    })
  }

  async sendOpportunityDeadlineExpiredEmail(options: {
    email: string
    recipientName?: string | null
    companyName?: string | null
    opportunityTitle: string
    deadlineDate: string
    manageUrl?: string | null
    reminderCount?: number
  }): Promise<void> {
    const recipientName = options.recipientName?.trim() || 'there'
    const companyName = options.companyName?.trim() || 'your company'
    const frontendUrl = this.config.get<string>('FRONTEND_URL', 'https://internshipsa.interviewaxis.com').replace(/\/$/, '')
    const rawManageUrl = options.manageUrl?.trim() || ''
    const manageUrl = rawManageUrl
      ? (rawManageUrl.startsWith('http://') || rawManageUrl.startsWith('https://')
          ? rawManageUrl
          : `${frontendUrl}${rawManageUrl.startsWith('/') ? rawManageUrl : `/${rawManageUrl}`}`)
      : ''
    const reminderCount = Math.max(1, Number(options.reminderCount) || 1)
    const isReminder = reminderCount > 1
    const subject = isReminder
      ? `Reminder: ${options.opportunityTitle} deadline has expired`
      : `Job deadline expired for ${options.opportunityTitle}`
    const actionBlock = manageUrl
      ? `
        <div style="margin:24px 0;text-align:center">
          <a href="${manageUrl}" style="display:inline-block;background:#C41E3A;color:#ffffff;padding:14px 30px;border-radius:8px;text-decoration:none;font-weight:700;font-size:15px">Update Job Deadline</a>
        </div>
      `
      : ''
    const body = `
      <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Hi ${recipientName},</p>
      <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">The application deadline for <strong>${options.opportunityTitle}</strong> at <strong>${companyName}</strong> expired on <strong>${options.deadlineDate}</strong>.</p>
      <p style="margin:0 0 18px;color:#666;font-size:14px;line-height:1.6">The job has been marked as expired, so candidates can no longer apply. Please update the deadline if you want to reopen applications.</p>
      ${actionBlock}
      <p style="margin:0;color:#888;font-size:13px;line-height:1.6">${isReminder ? 'This is a reminder because the deadline is still expired and has not been updated yet.' : 'We will continue sending reminders until the deadline is updated.'}</p>
    `

    await this.send({
      to: options.email,
      subject,
      html: this.buildEmailLayout('Job deadline expired', subject, body),
      text: `Hi ${recipientName}, the application deadline for ${options.opportunityTitle} at ${companyName} expired on ${options.deadlineDate}. Please update the deadline.${manageUrl ? ` Manage job: ${manageUrl}` : ''}`,
    })
  }

  async sendJobAlertEmail(options: {
    email: string
    recipientName?: string | null
    jobTitle: string
    companyName?: string | null
    location?: string | null
    applyUrl: string
  }): Promise<void> {
    const recipientName = options.recipientName?.trim() || 'there'
    const companyName = options.companyName?.trim() || 'a company on Interview Axis'
    const location = options.location?.trim() || 'Location not specified'
    const subject = `New job alert: ${options.jobTitle} at ${companyName}`
    const body = `
      <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Hi ${recipientName},</p>
      <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">A new opportunity matching your platform access is now live on Interview Axis.</p>
      <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px">
        <tr><td style="padding:18px 20px">
          <p style="margin:0 0 10px;color:#111827;font-size:16px;font-weight:700">${options.jobTitle}</p>
          <p style="margin:0 0 6px;color:#4b5563;font-size:14px"><strong>Company:</strong> ${companyName}</p>
          <p style="margin:0;color:#4b5563;font-size:14px"><strong>Location:</strong> ${location}</p>
        </td></tr>
      </table>
      <div style="margin:0 0 22px;text-align:center">
        <a href="${options.applyUrl}" style="display:inline-block;background:#C41E3A;color:#ffffff;padding:14px 30px;border-radius:8px;text-decoration:none;font-weight:700;font-size:15px">View Job & Apply</a>
      </div>
      <p style="margin:0;color:#666;font-size:14px;line-height:1.6">Review the opportunity details and submit your application if the role matches your profile.</p>
    `

    await this.send({
      to: options.email,
      subject,
      html: this.buildEmailLayout('New job opportunity is live', subject, body),
      text: `Hi ${recipientName}, a new job is live on Interview Axis: ${options.jobTitle} at ${companyName}. Location: ${location}. Apply here: ${options.applyUrl}`,
    })
  }

  async sendVerificationEmail(email: string, firstName: string, code: string): Promise<void> {
    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 20px">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08)">
        <tr><td style="background:#C41E3A;padding:28px 40px;text-align:center">
          <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700">Interview Axis</h1>
        </td></tr>
        <tr><td style="padding:40px">
          <h2 style="margin:0 0 12px;color:#1a1a2e;font-size:20px">Verify your email address</h2>
          <p style="margin:0 0 24px;color:#555;font-size:15px;line-height:1.6">Hi ${firstName || 'there'},<br>Use the code below to verify your email address. It expires in 24 hours.</p>
          <div style="background:#f9f9f9;border:2px dashed #C41E3A;border-radius:10px;padding:24px;text-align:center;margin:0 0 24px">
            <span style="font-size:40px;font-weight:900;letter-spacing:12px;color:#C41E3A;font-family:monospace">${code}</span>
          </div>
          <p style="margin:0;color:#888;font-size:13px">If you did not create an account, you can safely ignore this email.</p>
        </td></tr>
        <tr><td style="background:#f9f9f9;padding:20px 40px;text-align:center">
          <p style="margin:0;color:#aaa;font-size:12px">&copy; ${new Date().getFullYear()} Interview Axis. All rights reserved.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

    await this.send({
      to: email,
      subject: 'Verify your Interview Axis email',
      html,
      text: `Your verification code is: ${code}. It expires in 24 hours.`,
    })
  }

  async sendPasswordResetEmail(email: string, firstName: string, resetUrl: string): Promise<void> {
    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 20px">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08)">
        <tr><td style="background:#C41E3A;padding:28px 40px;text-align:center">
          <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700">Interview Axis</h1>
        </td></tr>
        <tr><td style="padding:40px">
          <h2 style="margin:0 0 12px;color:#1a1a2e;font-size:20px">Reset your password</h2>
          <p style="margin:0 0 24px;color:#555;font-size:15px;line-height:1.6">Hi ${firstName || 'there'},<br>Click the button below to reset your password. This link expires in 1 hour.</p>
          <div style="text-align:center;margin:0 0 24px">
            <a href="${resetUrl}" style="display:inline-block;background:#C41E3A;color:#ffffff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:700;font-size:15px">Reset Password</a>
          </div>
          <p style="margin:0;color:#888;font-size:13px">If you did not request a password reset, you can safely ignore this email.</p>
        </td></tr>
        <tr><td style="background:#f9f9f9;padding:20px 40px;text-align:center">
          <p style="margin:0;color:#aaa;font-size:12px">&copy; ${new Date().getFullYear()} Interview Axis. All rights reserved.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

    await this.send({
      to: email,
      subject: 'Reset your Interview Axis password',
      html,
      text: `Reset your password: ${resetUrl}. This link expires in 1 hour.`,
    })
  }

  async sendRecruiterInviteEmail(
    email: string,
    recipientName: string,
    companyName: string,
    inviterName: string,
    setupUrl: string,
  ): Promise<void> {
    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 20px">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08)">
        <tr><td style="background:#0f172a;padding:28px 40px;text-align:center">
          <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700">Interview Axis</h1>
        </td></tr>
        <tr><td style="padding:40px">
          <h2 style="margin:0 0 12px;color:#1a1a2e;font-size:20px">You have been invited as a recruiter</h2>
          <p style="margin:0 0 24px;color:#555;font-size:15px;line-height:1.6">Hi ${recipientName || 'there'},<br>${inviterName || 'A team admin'} invited you to join <strong>${companyName}</strong> as a recruiter on Interview Axis.</p>
          <div style="text-align:center;margin:0 0 24px">
            <a href="${setupUrl}" style="display:inline-block;background:#C41E3A;color:#ffffff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:700;font-size:15px">Set up your account</a>
          </div>
          <p style="margin:0 0 12px;color:#666;font-size:13px;line-height:1.6">Use the button above to set your password and access your recruiter dashboard.</p>
          <p style="margin:0;color:#888;font-size:13px">If you were not expecting this invite, you can safely ignore this email.</p>
        </td></tr>
        <tr><td style="background:#f9f9f9;padding:20px 40px;text-align:center">
          <p style="margin:0;color:#aaa;font-size:12px">&copy; ${new Date().getFullYear()} Interview Axis. All rights reserved.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

    await this.send({
      to: email,
      subject: `Recruiter invite for ${companyName}`,
      html,
      text: `${inviterName || 'A team admin'} invited you to join ${companyName} as a recruiter. Set up your account here: ${setupUrl}`,
    })
  }

  async sendStudentWelcomeEmail(
    email: string,
    recipientName: string,
    setupUrl: string,
  ): Promise<void> {
    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 20px">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08)">
        <tr><td style="background:#0f172a;padding:28px 40px;text-align:center">
          <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700">Interview Axis</h1>
        </td></tr>
        <tr><td style="padding:40px">
          <h2 style="margin:0 0 12px;color:#1a1a2e;font-size:20px">Your student account is ready</h2>
          <p style="margin:0 0 18px;color:#555;font-size:15px;line-height:1.6">Hi ${recipientName || 'there'},<br>Your institute created your Interview Axis student account.</p>
          <p style="margin:0 0 20px;color:#555;font-size:14px;line-height:1.6">Your login email is <strong>${email}</strong>. Use the button below to set your password and access your account.</p>
          <div style="text-align:center;margin:0 0 24px">
            <a href="${setupUrl}" style="display:inline-block;background:#C41E3A;color:#ffffff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:700;font-size:15px">Set Password</a>
          </div>
          <p style="margin:0;color:#888;font-size:13px;line-height:1.6">If you were not expecting this account, you can safely ignore this email.</p>
        </td></tr>
        <tr><td style="background:#f9f9f9;padding:20px 40px;text-align:center">
          <p style="margin:0;color:#aaa;font-size:12px">&copy; ${new Date().getFullYear()} Interview Axis. All rights reserved.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

    await this.send({
      to: email,
      subject: 'Your Interview Axis student account',
      html,
      text: `Your Interview Axis student account is ready. Login email: ${email}. Set your password here: ${setupUrl}`,
    })
  }

  async sendOfferLetterEmail(
    email: string,
    recipientName: string,
    companyName: string,
    designation: string,
    offerUrl: string,
    validUntil?: string | null,
  ): Promise<void> {
    const expiryLine = validUntil
      ? `<p style="margin:0 0 16px;color:#555;font-size:14px;line-height:1.6">Please review and respond by <strong>${validUntil}</strong>.</p>`
      : ''

    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 20px">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08)">
        <tr><td style="background:#0f172a;padding:28px 40px;text-align:center">
          <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700">Interview Axis</h1>
        </td></tr>
        <tr><td style="padding:40px">
          <h2 style="margin:0 0 12px;color:#1a1a2e;font-size:20px">Your offer letter is ready</h2>
          <p style="margin:0 0 16px;color:#555;font-size:15px;line-height:1.6">Hi ${recipientName || 'there'},<br>You have received an offer for <strong>${designation || 'your role'}</strong> from <strong>${companyName || 'the hiring team'}</strong>.</p>
          ${expiryLine}
          <div style="text-align:center;margin:0 0 24px">
            <a href="${offerUrl}" style="display:inline-block;background:#C41E3A;color:#ffffff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:700;font-size:15px">Review Offer Letter</a>
          </div>
          <p style="margin:0;color:#888;font-size:13px;line-height:1.6">If the button does not work, copy and paste this link into your browser:</p>
          <p style="margin:8px 0 0;color:#0f172a;font-size:13px;word-break:break-all">${offerUrl}</p>
        </td></tr>
        <tr><td style="background:#f9f9f9;padding:20px 40px;text-align:center">
          <p style="margin:0;color:#aaa;font-size:12px">&copy; ${new Date().getFullYear()} Interview Axis. All rights reserved.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

    await this.send({
      to: email,
      subject: `${companyName || 'Interview Axis'} offer letter`,
      html,
      text: `Hi ${recipientName || 'there'}, you have received an offer for ${designation || 'your role'} from ${companyName || 'the hiring team'}. Review it here: ${offerUrl}`,
    })
  }

  async sendOnboardingInviteEmail(
    email: string,
    recipientName: string,
    designation: string,
    onboardingUrl: string,
    joiningDate?: string | null,
  ): Promise<void> {
    const joiningLine = joiningDate
      ? `<p style="margin:0 0 16px;color:#555;font-size:14px;line-height:1.6">Your tentative joining date is <strong>${joiningDate}</strong>.</p>`
      : ''

    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 20px">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08)">
        <tr><td style="background:#0f172a;padding:28px 40px;text-align:center">
          <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700">Interview Axis</h1>
        </td></tr>
        <tr><td style="padding:40px">
          <h2 style="margin:0 0 12px;color:#1a1a2e;font-size:20px">Your onboarding is ready</h2>
          <p style="margin:0 0 16px;color:#555;font-size:15px;line-height:1.6">Hi ${recipientName || 'there'},<br>Your onboarding steps for <strong>${designation || 'your role'}</strong> are now available on Interview Axis.</p>
          ${joiningLine}
          <div style="text-align:center;margin:0 0 24px">
            <a href="${onboardingUrl}" style="display:inline-block;background:#C41E3A;color:#ffffff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:700;font-size:15px">Open Onboarding</a>
          </div>
          <p style="margin:0;color:#888;font-size:13px;line-height:1.6">If the button does not work, copy and paste this link into your browser:</p>
          <p style="margin:8px 0 0;color:#0f172a;font-size:13px;word-break:break-all">${onboardingUrl}</p>
        </td></tr>
        <tr><td style="background:#f9f9f9;padding:20px 40px;text-align:center">
          <p style="margin:0;color:#aaa;font-size:12px">&copy; ${new Date().getFullYear()} Interview Axis. All rights reserved.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

    await this.send({
      to: email,
      subject: 'Your onboarding is ready',
      html,
      text: `Hi ${recipientName || 'there'}, your onboarding for ${designation || 'your role'} is ready. Open it here: ${onboardingUrl}`,
    })
  }
}
