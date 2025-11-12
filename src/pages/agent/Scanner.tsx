import { useState, useEffect } from 'react';
import { Layout } from '../../components/Layout';
import { Sidebar } from '../../components/Sidebar';
import { Ticket, History, ScanLine, CheckCircle, XCircle } from 'lucide-react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { supabase } from '../../lib/supabase';

const navItems = [
  { to: '/agent', icon: Ticket, label: 'Vente de Billets' },
  { to: '/agent/history', icon: History, label: 'Historique' },
  { to: '/agent/scanner', icon: ScanLine, label: 'Scanner QR' },
];

interface TicketInfo {
  id: string;
  client_name: string;
  client_phone: string;
  class: string;
  travel_date: string;
  status: string;
  route: {
    departure: string;
    arrival: string;
    departure_time: string;
  };
}

export function Scanner() {
  const [scannedTicket, setScannedTicket] = useState<TicketInfo | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanner, setScanner] = useState<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    const html5QrcodeScanner = new Html5QrcodeScanner(
      'qr-reader',
      { fps: 10, qrbox: { width: 250, height: 250 } },
      false
    );

    html5QrcodeScanner.render(onScanSuccess, onScanFailure);
    setScanner(html5QrcodeScanner);

    return () => {
      html5QrcodeScanner.clear();
    };
  }, []);

  const onScanSuccess = async (decodedText: string) => {
    setScanError(null);
    await validateTicket(decodedText);
  };

  const onScanFailure = (error: string) => {
    console.log('Scan error:', error);
  };

  const validateTicket = async (qrCode: string) => {
    try {
      const { data, error } = await supabase
        .from('tickets')
        .select(`
          *,
          routes!tickets_route_id_fkey(departure, arrival, departure_time)
        `)
        .eq('qr_code', qrCode)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        setScanError('Billet non trouvé');
        return;
      }

      const ticketInfo: TicketInfo = {
        ...data,
        route: (data.routes as unknown as { departure: string; arrival: string; departure_time: string }),
      };

      setScannedTicket(ticketInfo);

      if (data.status === 'valid') {
        await supabase
          .from('tickets')
          .update({ status: 'used' })
          .eq('id', data.id);
      }
    } catch (error) {
      console.error('Error validating ticket:', error);
      setScanError('Erreur lors de la validation du billet');
    }
  };

  const handleReset = () => {
    setScannedTicket(null);
    setScanError(null);
  };

  return (
    <Layout sidebar={<Sidebar items={navItems} />}>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-[#0D1B2A] mb-2">Scanner QR Code</h2>
          <p className="text-gray-600">Valider les billets des passagers</p>
        </div>

        {!scannedTicket && !scanError && (
          <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
            <div id="qr-reader" className="w-full"></div>
          </div>
        )}

        {scanError && (
          <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
            <div className="flex flex-col items-center justify-center py-8">
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-4">
                <XCircle className="w-12 h-12 text-red-600" />
              </div>
              <h3 className="text-2xl font-bold text-red-600 mb-2">Billet Invalide</h3>
              <p className="text-gray-600 mb-6">{scanError}</p>
              <button
                onClick={handleReset}
                className="px-6 py-3 bg-[#0073CF] hover:bg-[#003C8F] text-white font-semibold rounded-xl transition-all shadow-md"
              >
                Scanner un Autre Billet
              </button>
            </div>
          </div>
        )}

        {scannedTicket && (
          <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
            <div className="flex flex-col items-center justify-center mb-6">
              <div
                className={`w-20 h-20 rounded-full flex items-center justify-center mb-4 ${
                  scannedTicket.status === 'valid'
                    ? 'bg-green-100'
                    : scannedTicket.status === 'used'
                    ? 'bg-yellow-100'
                    : 'bg-red-100'
                }`}
              >
                {scannedTicket.status === 'valid' ? (
                  <CheckCircle className="w-12 h-12 text-green-600" />
                ) : scannedTicket.status === 'used' ? (
                  <CheckCircle className="w-12 h-12 text-yellow-600" />
                ) : (
                  <XCircle className="w-12 h-12 text-red-600" />
                )}
              </div>
              <h3
                className={`text-2xl font-bold mb-2 ${
                  scannedTicket.status === 'valid'
                    ? 'text-green-600'
                    : scannedTicket.status === 'used'
                    ? 'text-yellow-600'
                    : 'text-red-600'
                }`}
              >
                {scannedTicket.status === 'valid'
                  ? 'Billet Valide'
                  : scannedTicket.status === 'used'
                  ? 'Billet Déjà Utilisé'
                  : 'Billet Annulé'}
              </h3>
            </div>

            <div className="border-t border-gray-200 pt-6 space-y-4">
              <div>
                <p className="text-sm text-gray-600">Passager</p>
                <p className="font-semibold text-[#0D1B2A] text-lg">{scannedTicket.client_name}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Départ</p>
                  <p className="font-semibold text-[#0D1B2A]">{scannedTicket.route.departure}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Arrivée</p>
                  <p className="font-semibold text-[#0D1B2A]">{scannedTicket.route.arrival}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Date de Voyage</p>
                  <p className="font-semibold text-[#0D1B2A]">
                    {new Date(scannedTicket.travel_date).toLocaleDateString('fr-FR')}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Heure</p>
                  <p className="font-semibold text-[#0D1B2A]">{scannedTicket.route.departure_time}</p>
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-600">Classe</p>
                <p className="font-semibold text-[#0D1B2A]">
                  {scannedTicket.class === 'economy' ? 'Économique' : 'Affaires'}
                </p>
              </div>
            </div>

            <button
              onClick={handleReset}
              className="w-full mt-6 px-6 py-3 bg-[#F9A825] hover:bg-[#F57C00] text-white font-semibold rounded-xl transition-all shadow-md"
            >
              Scanner un Autre Billet
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
}
