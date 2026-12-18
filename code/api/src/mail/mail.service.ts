import { Injectable, Logger } from '@nestjs/common';
import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import nodemailer, { type Transporter } from 'nodemailer';
import { Booking } from '../bookings/booking.entity';
import {
  buildTicketIcs,
  renderTicketEmail,
  ticketUrl,
} from './ticket.template';

export interface TicketDelivery {
  sent: boolean;
  transport: 'smtp' | 'preview' | 'error';
  to: string;
  previewPath?: string;
  error?: string;
}

@Injectable()
export class MailService {
  private readonly log = new Logger('Mail');
  private readonly transporter: Transporter;
  private readonly mode: 'smtp' | 'preview';
  private readonly from =
    process.env.MAIL_FROM || 'ReHo <reservation@reho.bj>';

  constructor() {
    const host = process.env.SMTP_HOST;
    if (host) {
      this.mode = 'smtp';
      const port = Number(process.env.SMTP_PORT || 587);
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure:
          process.env.SMTP_SECURE === 'true' ||
          (process.env.SMTP_SECURE !== 'false' && port === 465),
        auth: process.env.SMTP_USER
          ? {
              user: process.env.SMTP_USER,
              pass: process.env.SMTP_PASS ?? '',
            }
          : undefined,
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 25000,
      });
      this.log.log(`SMTP configuré via ${host}:${port}`);
    } else {
      this.mode = 'preview';
      this.transporter = nodemailer.createTransport({ jsonTransport: true });
      this.log.warn(
        'SMTP non configuré : les tickets sont générés dans api/data/outbox. Renseignez SMTP_HOST pour un envoi réel.',
      );
    }
  }

  private savePreview(booking: Booking, html: string, ics: string) {
    const dir = join(process.cwd(), 'data', 'outbox');
    mkdirSync(dir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const base = join(dir, `${booking.reference}-${stamp}`);
    writeFileSync(`${base}.html`, html, 'utf8');
    writeFileSync(`${base}.ics`, ics, 'utf8');
    return `${base}.html`;
  }

  async sendTicket(booking: Booking): Promise<TicketDelivery> {
    const to = booking.client?.email;
    if (!to) {
      this.log.error(`Réservation ${booking.reference} sans e-mail client.`);
      return { sent: false, transport: 'error', to: '', error: 'E-mail client manquant.' };
    }

    const html = renderTicketEmail(booking);
    const ics = buildTicketIcs(booking);
    const previewPath = this.savePreview(booking, html, ics);

    const nights = Math.max(
      0,
      Math.round(
        (Date.parse(`${booking.checkOut}T00:00:00Z`) -
          Date.parse(`${booking.checkIn}T00:00:00Z`)) /
          86400000,
      ),
    );
    const text = [
      `ReHo — votre ticket de séjour`,
      ``,
      `Client : ${booking.client.firstName} ${booking.client.lastName}`,
      `Chambre / Maison : ${booking.room?.name ?? '—'} (n° ${booking.room?.number ?? '—'})`,
      `Durée : ${nights} nuit(s)`,
      `Prix du séjour : ${booking.total} € — règlement sur place`,
      `Référence : ${booking.reference}`,
      ``,
      `Votre ticket en ligne : ${ticketUrl(booking)}`,
      ``,
      `ReHo — Boulevard de la Marina, Cotonou, Bénin`,
      `+229 21 30 12 40 · bonjour@reho.bj`,
    ].join('\n');

    try {
      const info = await this.transporter.sendMail({
        from: this.from,
        to,
        bcc: process.env.MAIL_BCC || undefined,
        replyTo: process.env.MAIL_REPLY_TO || 'reservation@reho.bj',
        subject: `Votre ticket ReHo — ${booking.reference}`,
        text,
        html,
        attachments: [
          {
            filename: `reho-${booking.reference}.ics`,
            content: ics,
            contentType: 'text/calendar; charset=utf-8; method=PUBLISH',
          },
        ],
      });

      if (this.mode === 'preview') {
        this.log.log(
          `Ticket ${booking.reference} généré pour ${to} (aperçu : ${previewPath}).`,
        );
        return { sent: false, transport: 'preview', to, previewPath };
      }

      this.log.log(
        `Ticket ${booking.reference} envoyé à ${to} (${(info as { messageId?: string }).messageId ?? 'smtp'}).`,
      );
      return { sent: true, transport: 'smtp', to };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.log.error(
        `Échec de l’envoi du ticket ${booking.reference} à ${to} : ${message}`,
      );
      return { sent: false, transport: 'error', to, previewPath, error: message };
    }
  }
}
