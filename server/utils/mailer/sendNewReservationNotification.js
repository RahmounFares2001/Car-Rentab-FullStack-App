// utils/mailer/sendNewReservationNotification.js
import nodemailer from "nodemailer";

export const transporter = nodemailer.createTransport({
  host: "smtp.hostinger.com",
  port: 465,
  secure: true,
  auth: {
    user: process.env.MAILER_USER,
    pass: process.env.MAILER_PASSWORD,
  },
});

export const sendNewReservationNotification = async ({
  fullName,
  email,
  phone,
  pickupLocation,
  dropoffLocation,
  pickupDate,
  dropoffDate,
  pickupTime,
  dropoffTime,
  flightNumber,
  totalPrice,
  carBrand,
  carModel,
  carType,
}) => {
  try {
    const formatDate = (date) =>
      date ? new Date(date).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
        <h2 style="color: #111111; text-align: center; margin-bottom: 24px;">
          Nouvelle réservation payée - RENT A CAR
        </h2>

        <p style="margin: 16px 0; font-size: 15px;">
          <strong>Véhicule :</strong> ${carBrand || "—"} ${carModel || "—"} (${carType || "—"})
        </p>

        <table style="width: 100%; border-collapse: collapse; font-size: 15px;">
          <tr>
            <td style="padding: 10px 0; font-weight: bold; width: 180px;">Prise en charge :</td>
            <td style="padding: 10px 0;">${formatDate(pickupDate)} à ${pickupTime || "—"}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; font-weight: bold;">Lieu prise en charge :</td>
            <td style="padding: 10px 0;">${pickupLocation || "—"}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; font-weight: bold;">Restitution :</td>
            <td style="padding: 10px 0;">${formatDate(dropoffDate)} à ${dropoffTime || "—"}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; font-weight: bold;">Lieu restitution :</td>
            <td style="padding: 10px 0;">${dropoffLocation || "—"}</td>
          </tr>
          ${
            flightNumber
              ? `<tr>
                   <td style="padding: 10px 0; font-weight: bold;">Numéro de vol :</td>
                   <td style="padding: 10px 0;">${flightNumber}</td>
                 </tr>`
              : ""
          }
          <tr>
            <td style="padding: 10px 0; font-weight: bold;">Montant total :</td>
            <td style="padding: 10px 0; font-weight: bold; color: #111111;">
              ${totalPrice ? totalPrice.toLocaleString("fr-MA") + " TND" : "—"}
            </td>
          </tr>
        </table>

        <hr style="margin: 24px 0; border: 0; border-top: 1px solid #eee;" />

        <p style="font-size: 14px; color: #111111; text-align: center;">
          Client : ${fullName || "—"} • ${email || "—"} • ${phone || "—"}
        </p>
      </div>
    `;

    // list of recipients 
    const internalRecipients = [
          process.env.MAILER_USER,
          process.env.MAILER_USER2,
          process.env.MAILER_USER3,
          process.env.MAILER_USER4,
        ].filter(Boolean);
    
    const allRecipients = Array.from(new Set([email, ...internalRecipients].filter(Boolean)));

    const mailOptions = {
      from: `"RENT A CAR" <${process.env.MAILER_USER}>`,
      to: allRecipients.join(', '), 
      subject: "Nouvelle réservation payée - RENT A CAR",
      html,
      text: `Nouvelle réservation payée\n\nVéhicule: ${carBrand} ${carModel} (${carType})\nPrise en charge: ${formatDate(
        pickupDate
      )} à ${pickupTime || "—"} (${pickupLocation})\nRestitution: ${formatDate(dropoffDate)} à ${dropoffTime || "—"} (${dropoffLocation})\nMontant total: ${
        totalPrice ? totalPrice.toLocaleString("fr-MA") + " TND" : "—"
      }\n\nClient: ${fullName} - ${email} - ${phone}`,
    };

    const info = await transporter.sendMail(mailOptions);
    return info;
  } catch (err) {
    console.error("Erreur lors de l'envoi de la notification admin:", err);
    throw err;
  }
};