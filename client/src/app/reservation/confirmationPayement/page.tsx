export default function PayementCIBPage() {
  return (
    <div className="container mx-auto px-2 sm:px-4 pt-28 md:py-28">
      <div className="max-w-2xl mx-auto text-center">
        <div className="mb-8">
          <div className="h-16 w-16 text-green-600 mx-auto mb-4" />
          <h1 className="text-2xl sm:text-3xl font-bold text-yellow-600 mb-2">
            Réservation en attente de confirmation
          </h1>
          <p className="text-xs sm:text-lg text-gray-600">
            Merci pour votre demande. Votre réservation a bien été enregistrée, mais elle n&apos;est pas encore confirmée.
          </p>
        </div>

        <div className="mb-8 flex flex-col gap-5 border px-2 sm:px-6 md:px-8 py-6 md:py-8 rounded">
          <h2 className="sm:text-xl md:text-2xl font-semibold">Que se passe-t-il maintenant ?</h2>
          <div className="space-y-4 text-left text-sm sm:text-md md:text-lg">
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-green-600 font-bold text-sm">1</span>
              </div>
              <div>
                <h3 className="font-semibold">Réservation enregistrée</h3>
                <p className="text-gray-600 text-xs sm:text-sm">
                  Nous avons bien reçu les informations de votre réservation. Son statut est actuellement &quot;En attente&quot;.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-green-600 font-bold text-sm">2</span>
              </div>
              <div>
                <h3 className="font-semibold">Paiement par virement (CIB)</h3>
                <p className="text-gray-600 text-xs sm:text-sm">
                  Un membre de notre équipe vous contactera très prochainement (par téléphone ou email) afin de finaliser le paiement.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-green-600 font-bold text-sm">3</span>
              </div>
              <div>
                <h3 className="font-semibold">Récupération du véhicule</h3>
                <p className="text-gray-600 text-xs sm:text-sm">
                  Une fois le paiement confirmé, vous pourrez récupérer le véhicule à la date, l&apos;heure et le lieu convenus lors de votre réservation.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-8">
          <h3 className="font-semibold text-green-800 mb-2">Besoin d&apos;aide ?</h3>
          <p className="text-green-700 text-sm mb-4">
            Notre équipe support est là pour vous aider. Contactez-nous si vous avez des questions.
          </p>
          <div className="space-y-1 text-sm text-green-700">
            <p>📧 info@rentacar.dz</p>
            <p>📧 reservations@rentacar.dz</p>
            <p>📞 +213000000000</p>
            <p>WhatsApp (24h/24) +213000000000</p>
            <p>🕒 Sam - Dim: 9h00 - 17h00</p>
          </div>
        </div>

        <div className="mt-12 text-center">
          <h2 className="sm:text-xl md:text-2xl font-bold mb-2 sm:mb-4">Merci de votre confiance !</h2>
          <p className="text-gray-600 mb-4 sm:mb-6 text-xs sm:text-sm md:text-lg">
            Chez Rent A Car, nous mettons tout en œuvre pour que votre expérience de location soit simple, rapide et sereine.
          </p>
          <div className="text-green-600 font-semibold text-lg cursor-pointer mb-5">
            Rent A Car
          </div>
        </div>
      </div>
    </div>
  );
}
