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

export const sendProlongationRequestNotification = async ({
  fullName,
  email,
  phone,
  carBrand,
  carModel,
  carType,
  currentDropoffDate,
  newDropoffDate,
  additionalDays,
  totalPrice,
  reduction,
  reservationId,
}) => {
  try {
    const formatDate = (date) =>
      date ? new Date(date).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
        <h2 style="color: #111111; text-align: center; margin-bottom: 24px;">
          Demande de prolongation - RENT A CAR
        </h2>

        <p style="margin: 16px 0; font-size: 15px;">
          <strong>Véhicule :</strong> ${carBrand || "—"} ${carModel || "—"} ${carType ? `(${carType})` : ""}
        </p>

        <table style="width: 100%; border-collapse: collapse; font-size: 15px;">
          <tr>
            <td style="padding: 10px 0; font-weight: bold; width: 220px;">Date de restitution actuelle :</td>
            <td style="padding: 10px 0;">${formatDate(currentDropoffDate)}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; font-weight: bold;">Nouvelle date de restitution :</td>
            <td style="padding: 10px 0;">${formatDate(newDropoffDate)}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; font-weight: bold;">Jours supplémentaires :</td>
            <td style="padding: 10px 0;">${additionalDays ?? "—"}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; font-weight: bold;">Réduction appliquée :</td>
            <td style="padding: 10px 0;">${reduction != null ? reduction + " %" : "—"}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; font-weight: bold;">Montant total prolongation :</td>
            <td style="padding: 10px 0; font-weight: bold; color: #111111;">
              ${totalPrice ? Number(totalPrice).toLocaleString("fr-MA") + " TND" : "—"}
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 0; font-weight: bold;">Réservation :</td>
            <td style="padding: 10px 0;">${reservationId || "—"}</td>
          </tr>
        </table>

        <hr style="margin: 24px 0; border: 0; border-top: 1px solid #eee;" />

        <p style="font-size: 14px; color: #111111; text-align: center;">
          Client : ${fullName || "—"} • ${email || "—"} • ${phone || "—"}
        </p>
      </div>
    `;

    const htmlContent = generateContactHtml({ fullName, email, phone, subject, message });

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
      subject: "Nouvelle demande de prolongation - RENT A CAR",
      html,
      text: `Nouvelle demande de prolongation\n\nVéhicule: ${carBrand} ${carModel} ${carType ? `(${carType})` : ""}\nDate de restitution actuelle: ${formatDate(
        currentDropoffDate
      )}\nNouvelle date de restitution: ${formatDate(newDropoffDate)}\nJours supplémentaires: ${additionalDays}\nRéduction: ${reduction}%\nMontant total: ${
        totalPrice ? Number(totalPrice).toLocaleString("fr-MA") + " TND" : "—"
      }\nRéservation: ${reservationId}\n\nClient: ${fullName} - ${email} - ${phone}`,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("Prolongation admin notification sent:", info.messageId);
    return info;
  } catch (err) {
    console.error("Erreur lors de l'envoi de la notification de prolongation:", err);
    throw err;
  }
};