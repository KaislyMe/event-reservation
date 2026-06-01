import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'localhost',
  port: Number(process.env.SMTP_PORT) || 25,
  secure: false,
});

export async function sendBookingConfirmation(
  email: string,
  eventTitle: string,
  date: string,
  timeSlot: string,
): Promise<void> {
  const mailOptions = {
    from: process.env.SMTP_FROM || 'noreply@event-reservation.local',
    to: email,
    subject: `预约确认 - ${eventTitle}`,
    html: `
      <h2>预约确认</h2>
      <p>您已成功预约以下活动：</p>
      <table>
        <tr><td><strong>活动名称：</strong></td><td>${eventTitle}</td></tr>
        <tr><td><strong>日期：</strong></td><td>${date}</td></tr>
        <tr><td><strong>时间段：</strong></td><td>${timeSlot}</td></tr>
      </table>
      <p>感谢您的预约！</p>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`[EMAIL] 已发送确认邮件至 ${email}`);
  } catch (err) {
    console.log(`[EMAIL] SMTP 未配置，将确认信息输出到控制台：`);
    console.log(`  收件人: ${email}`);
    console.log(`  活动: ${eventTitle}`);
    console.log(`  日期: ${date}`);
    console.log(`  时间段: ${timeSlot}`);
  }
}
