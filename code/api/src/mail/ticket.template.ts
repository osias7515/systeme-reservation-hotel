import { Booking } from '../bookings/booking.entity';

const BRAND = {
  name: 'ReHo',
  tagline: 'Hôtel boutique · Cotonou',
  address: 'Boulevard de la Marina, Cotonou, Bénin',
  phone: '+229 21 30 12 40',
  email: 'bonjour@reho.bj',
  site: process.env.PUBLIC_WEB_URL || 'http://localhost:5173',
  api: process.env.PUBLIC_API_URL || 'http://localhost:3001/api',
};

const money = (value: number) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(value || 0);

const longDate = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${iso}T12:00:00Z`));

const nightsBetween = (checkIn: string, checkOut: string) =>
  Math.max(
    0,
    Math.round(
      (Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) /
        86400000,
    ),
  );

const escapeHtml = (value: unknown) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');

export function ticketUrl(booking: Booking) {
  const email = encodeURIComponent(booking.client?.email ?? '');
  return `${BRAND.api}/bookings/${booking.id}/ticket?email=${email}`;
}

export function buildTicketIcs(booking: Booking) {
  const dt = (iso: string) => iso.replaceAll('-', '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ReHo//Reservation//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${booking.reference}@reho.bj`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
    `DTSTART;VALUE=DATE:${dt(booking.checkIn)}`,
    `DTEND;VALUE=DATE:${dt(booking.checkOut)}`,
    `SUMMARY:Séjour au ReHo — ${booking.room?.name ?? 'Chambre'}`,
    `DESCRIPTION:Ticket ${booking.reference} — ${booking.client?.firstName ?? ''} ${booking.client?.lastName ?? ''}`,
    `LOCATION:${BRAND.address}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

/**
 * Carte de ticket réutilisée dans l'e-mail et dans la page imprimable.
 * Contenu volontairement minimal : client, chambre / maison, durée, prix.
 */
export function renderTicketBody(booking: Booking) {
  const nights = nightsBetween(booking.checkIn, booking.checkOut);
  const client = `${booking.client?.firstName ?? ''} ${booking.client?.lastName ?? ''}`.trim();
  const room = booking.room;
  const roomLabel = room?.name ?? '—';
  const roomRef = room ? `N° ${room.number}` : '';
  const url = ticketUrl(booking);
  const cancelled = booking.status === 'cancelled';

  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#F5EFE6;">
    <tr>
      <td align="center" style="padding:32px 14px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;border-collapse:collapse;background:#ffffff;border:1px solid #e4ddd2;">
          <tr>
            <td style="background:#10241E;padding:26px 30px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                <tr>
                  <td>
                    <span style="display:inline-block;width:38px;height:38px;line-height:38px;text-align:center;border:1px solid #B08D57;color:#B08D57;font-family:Georgia,'Times New Roman',serif;font-size:13px;letter-spacing:2px;vertical-align:middle;">RH</span>
                    <span style="display:inline-block;margin-left:12px;color:#F5EFE6;font-family:Georgia,'Times New Roman',serif;font-size:22px;letter-spacing:4px;vertical-align:middle;">REHO</span>
                  </td>
                  <td align="right" style="color:rgba(245,239,230,.55);font-family:Arial,Helvetica,sans-serif;font-size:9px;letter-spacing:2px;text-transform:uppercase;">
                    ${escapeHtml(BRAND.tagline)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:34px 30px 10px;">
              <p style="margin:0 0 10px;color:#B08D57;font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:3px;text-transform:uppercase;">Votre ticket de séjour</p>
              <h1 style="margin:0;color:#14110F;font-family:Georgia,'Times New Roman',serif;font-size:30px;font-weight:normal;line-height:1.15;">${escapeHtml(
                client || 'Cher voyageur',
              )}, ${cancelled ? 'votre réservation est annulée.' : 'votre séjour est confirmé.'}</h1>
              <p style="margin:14px 0 0;color:#6f675e;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.7;">
                ${
                  cancelled
                    ? 'Cette réservation a été annulée. Contactez la réception pour toute question.'
                    : 'Présentez ce ticket à votre arrivée. Il tient lieu de confirmation de réservation.'
                }
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 30px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#F5EFE6;border:1px solid #e4ddd2;">
                <tr>
                  <td colspan="2" style="padding:16px 20px;border-bottom:1px dashed #cfc4b3;">
                    <span style="display:block;color:#8a8177;font-family:Arial,Helvetica,sans-serif;font-size:9px;letter-spacing:2px;text-transform:uppercase;">Référence du ticket</span>
                    <span style="display:block;margin-top:4px;color:#14110F;font-family:'Courier New',monospace;font-size:20px;letter-spacing:2px;font-weight:bold;">${escapeHtml(
                      booking.reference,
                    )}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:18px 20px;border-bottom:1px dashed #cfc4b3;">
                    <span style="display:block;color:#8a8177;font-family:Arial,Helvetica,sans-serif;font-size:9px;letter-spacing:2px;text-transform:uppercase;">Client</span>
                    <span style="display:block;margin-top:4px;color:#14110F;font-family:Georgia,'Times New Roman',serif;font-size:18px;">${escapeHtml(
                      client || '—',
                    )}</span>
                  </td>
                  <td style="padding:18px 20px;border-bottom:1px dashed #cfc4b3;">
                    <span style="display:block;color:#8a8177;font-family:Arial,Helvetica,sans-serif;font-size:9px;letter-spacing:2px;text-transform:uppercase;">Chambre / Maison</span>
                    <span style="display:block;margin-top:4px;color:#14110F;font-family:Georgia,'Times New Roman',serif;font-size:18px;">${escapeHtml(
                      roomLabel,
                    )}</span>
                    <span style="display:block;margin-top:2px;color:#8a8177;font-family:Arial,Helvetica,sans-serif;font-size:11px;">${escapeHtml(
                      roomRef,
                    )}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:18px 20px;">
                    <span style="display:block;color:#8a8177;font-family:Arial,Helvetica,sans-serif;font-size:9px;letter-spacing:2px;text-transform:uppercase;">Durée</span>
                    <span style="display:block;margin-top:4px;color:#14110F;font-family:Georgia,'Times New Roman',serif;font-size:22px;">${nights} nuit${nights > 1 ? 's' : ''}</span>
                    <span style="display:block;margin-top:2px;color:#8a8177;font-family:Arial,Helvetica,sans-serif;font-size:11px;">soit ${nights} jour${nights > 1 ? 's' : ''}</span>
                  </td>
                  <td style="padding:18px 20px;">
                    <span style="display:block;color:#8a8177;font-family:Arial,Helvetica,sans-serif;font-size:9px;letter-spacing:2px;text-transform:uppercase;">Prix du séjour</span>
                    <span style="display:block;margin-top:4px;color:#14110F;font-family:Georgia,'Times New Roman',serif;font-size:22px;">${money(
                      booking.total,
                    )}</span>
                    <span style="display:block;margin-top:2px;color:#8a8177;font-family:Arial,Helvetica,sans-serif;font-size:11px;">règlement sur place</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:26px 30px 32px;">
              <a href="${url}" style="display:inline-block;padding:13px 22px;background:#10241E;color:#F5EFE6;font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:2px;text-transform:uppercase;text-decoration:none;">Voir / imprimer mon ticket</a>
              <p style="margin:16px 0 0;color:#a49b90;font-family:Arial,Helvetica,sans-serif;font-size:10px;line-height:1.6;">
                ${escapeHtml(BRAND.address)}<br>
                ${escapeHtml(BRAND.site)} · ${escapeHtml(BRAND.phone)}
              </p>
            </td>
          </tr>
        </table>
        <p style="max-width:640px;margin:14px auto 0;color:#a49b90;font-family:Arial,Helvetica,sans-serif;font-size:9px;line-height:1.6;text-align:center;">
          Séjour ${escapeHtml(booking.reference)} · ${escapeHtml(longDate(booking.checkIn))} → ${escapeHtml(
            longDate(booking.checkOut),
          )}
        </p>
      </td>
    </tr>
  </table>`;
}

export function renderTicketEmail(booking: Booking) {
  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Votre ticket ReHo — ${escapeHtml(booking.reference)}</title>
</head>
<body style="margin:0;padding:0;background:#F5EFE6;">
  ${renderTicketBody(booking)}
</body>
</html>`;
}

export function renderTicketPage(booking: Booking) {
  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Ticket ReHo — ${escapeHtml(booking.reference)}</title>
  <style>
    body { margin:0; background:#F5EFE6; }
    .print-bar { max-width:640px; margin:18px auto 0; padding:0 14px; text-align:right; }
    .print-bar button { border:1px solid #10241E; background:#10241E; color:#F5EFE6; padding:11px 18px; font:600 10px/1 Arial,sans-serif; letter-spacing:2px; text-transform:uppercase; cursor:pointer; }
    @media print { .print-bar { display:none; } body { background:#fff; } }
  </style>
</head>
<body>
  <div class="print-bar"><button type="button" onclick="window.print()">Imprimer le ticket</button></div>
  ${renderTicketBody(booking)}
</body>
</html>`;
}
