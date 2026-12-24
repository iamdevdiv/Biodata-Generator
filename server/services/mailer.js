import nodemailer from 'nodemailer'
import fs from 'fs'
import Settings from '../models/Settings.js'

export async function createTransporter(customConfig = null) {
  let config = customConfig
  if (!config) {
    const settings = await Settings.getSettings().catch(() => null)
    if (settings && (settings.smtpHost || settings.smtpUser)) {
      config = {
        host: settings.smtpHost || process.env.SMTP_HOST,
        port: Number(settings.smtpPort) || Number(process.env.SMTP_PORT) || 465,
        secure: settings.smtpSecure !== undefined ? settings.smtpSecure : (Number(settings.smtpPort) === 465),
        auth: {
          user: settings.smtpUser || process.env.SMTP_USER,
          pass: settings.smtpPass || process.env.SMTP_PASS,
        },
        fromName: settings.smtpFromName || settings.siteTitle || process.env.SMTP_FROM_NAME || 'JodiMaker',
        fromEmail: settings.smtpFromEmail || settings.smtpUser || process.env.SMTP_USER,
      }
    } else {
      config = {
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 465,
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
        fromName: process.env.SMTP_FROM_NAME || 'JodiMaker',
        fromEmail: process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER,
      }
    }
  }

  if (!config.host || !config.auth?.user) {
    throw new Error('SMTP is not configured. Please configure SMTP host and credentials in Admin > Biodata Delivery.')
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.auth.user,
      pass: config.auth.pass,
    },
  })

  return { transporter, config }
}

export function replacePlaceholders(template, variables) {
  if (!template) return ''
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return variables[key] !== undefined ? variables[key] : match
  })
}

export async function testSmtpConnection(customConfig, recipientEmail) {
  const { transporter, config } = await createTransporter(customConfig)
  await transporter.verify()

  if (recipientEmail) {
    await transporter.sendMail({
      from: `"${config.fromName}" <${config.fromEmail || config.auth.user}>`,
      to: recipientEmail,
      subject: `[Test Email] ${config.fromName} Biodata Delivery Connection Test`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; color: #1f2937;">
          <h2 style="color: #10B981; margin-top: 0;">SMTP Test Successful! 🎉</h2>
          <p style="font-size: 14px; line-height: 1.5;">This is a test email sent from your <strong>${config.fromName}</strong> biodata delivery configuration.</p>
          <p style="font-size: 14px; line-height: 1.5; color: #4b5563;">Your mail server credentials and connection are properly configured and ready to deliver biodata files to customers.</p>
          <div style="background: #f3f4f6; padding: 12px 16px; margin: 18px 0; border-radius: 4px; font-size: 13px;">
            <p style="margin: 3px 0;"><strong>SMTP Host:</strong> ${config.host}:${config.port}</p>
            <p style="margin: 3px 0;"><strong>Sender:</strong> ${config.fromName} &lt;${config.fromEmail || config.auth.user}&gt;</p>
          </div>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #9ca3af; margin: 0;">Sent at: ${new Date().toLocaleString()}</p>
        </div>
      `,
    })
  }

  return true
}

export async function sendBiodataEmail(order, overrideEmail = null) {
  const recipient = overrideEmail || order.customerEmail || order.formDataSnapshot?.email
  if (!recipient) {
    throw new Error('No recipient email address available for this order.')
  }

  const settings = await Settings.getSettings().catch(() => null)
  const { transporter, config } = await createTransporter()

  const attachments = []
  if (order.biodataPdfPath && fs.existsSync(order.biodataPdfPath)) {
    attachments.push({
      filename: `${order.customerName || 'biodata'}-biodata.pdf`,
      path: order.biodataPdfPath,
    })
  }
  if (order.biodataJpgPath && fs.existsSync(order.biodataJpgPath)) {
    attachments.push({
      filename: `${order.customerName || 'biodata'}-biodata.jpg`,
      path: order.biodataJpgPath,
    })
  }

  const variables = {
    customerName: order.customerName || 'Customer',
    orderId: order.orderId || '',
    templateName: order.templateName || 'Marriage Biodata',
    supportEmail: settings?.supportEmail || config.fromEmail || config.auth.user || '',
    supportPhone: settings?.supportPhone || '',
    supportWhatsApp: settings?.supportWhatsApp || '',
    siteTitle: settings?.siteTitle || 'JodiMaker',
  }

  const defaultSubject = 'Your JodiMaker Biodata is Ready — Order {{orderId}}'
  const defaultBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; color: #1f2937;">
      <h2 style="color: #9B1B30; margin-top: 0; font-size: 22px;">Your Marriage Biodata is Ready! 🎉</h2>
      <p style="font-size: 15px; line-height: 1.5;">Dear <strong>{{customerName}}</strong>,</p>
      <p style="font-size: 14px; line-height: 1.5; color: #4b5563;">Thank you for choosing {{siteTitle}}. Your personalized marriage biodata has been created and generated successfully.</p>
      
      <div style="background: #fdf2f4; border-left: 4px solid #9B1B30; padding: 12px 16px; margin: 18px 0; border-radius: 4px;">
        <p style="margin: 4px 0; font-size: 14px;"><strong>Order ID:</strong> {{orderId}}</p>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Template:</strong> {{templateName}}</p>
      </div>

      <p style="font-size: 14px; line-height: 1.5; color: #4b5563;">Your print-ready files are attached to this email as high-resolution <strong>PDF</strong> and <strong>JPG</strong> formats.</p>

      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e5e7eb; font-size: 13px; color: #6b7280;">
        <p style="margin: 4px 0;">Need any changes within 30 days? Reply directly to this email or reach us at <a href="mailto:{{supportEmail}}" style="color: #9B1B30; text-decoration: none;">{{supportEmail}}</a>.</p>
        <p style="margin: 12px 0 0; font-weight: bold; color: #9B1B30;">— Team {{siteTitle}}</p>
      </div>
    </div>
  `

  const subjectTemplate = settings?.emailSubject || defaultSubject
  const bodyTemplate = settings?.emailBody || defaultBody

  const subject = replacePlaceholders(subjectTemplate, variables)
  const html = replacePlaceholders(bodyTemplate, variables)

  await transporter.sendMail({
    from: `"${config.fromName}" <${config.fromEmail || config.auth.user}>`,
    to: recipient,
    subject,
    html,
    attachments,
  })

  console.log(`[MAILER] Biodata email sent successfully to ${recipient} for order ${order.orderId}`)
  return true
}
