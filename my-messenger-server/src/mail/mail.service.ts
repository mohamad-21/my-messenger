import { Injectable } from "@nestjs/common";
import { Resend } from "resend";

@Injectable()
export class MailService {
  private readonly resend = new Resend(process.env.RESEND_API_KEY);

  async sendVerificationEmail(email: string, verificationUrl: string) {
    const { data, error } = await this.resend.emails.send({
      from: process.env.MAIL_FROM!,
      to: email,
      subject: "Verify your email",
      html: `
          <h2>Verify your email</h2>

          <p>
            Click the button below to verify your email.
          </p>

          <a
            href="${verificationUrl}"
            style="
              display:inline-block;
              padding:12px 20px;
              background:#000;
              color:#fff;
              text-decoration:none;
              border-radius:8px;
            "
          >
            Verify email
          </a>
        `,
    });

    if (error) {
      throw new Error(`Failed to send email: ${error.message}`);
    }

    return data;
  }
}
