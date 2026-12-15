import { useState } from "react";
import { User as UserIcon, Mail, Phone, Calendar, FileText, Download } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { User } from "@/types";

interface ClientDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  client: User;
}

interface ImageDialogProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  fileName: string;
}

function ImageDialog({ isOpen, onClose, imageUrl, fileName }: ImageDialogProps) {
  const secureImageUrl = `/api/secure-docs${imageUrl}`;

  const handleDownload = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE}${secureImageUrl}`, {
        credentials: "include", // Send admin_token cookie
        headers: {
          Accept: "image/*",
        },
      });
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Download failed: ${response.status} ${response.statusText}, Response: ${errorText}`);
        throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(`Download error: ${error.message}`);
      alert("Erreur lors du téléchargement de l'image.");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Visualisation du document</DialogTitle>
          <DialogDescription>Image du document</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4">
          <img
            src={`${import.meta.env.VITE_API_BASE}${secureImageUrl}`}
            alt="Document"
            className="max-w-full max-h-[60vh] object-contain rounded-lg"
            onError={async (e) => {
              try {
                const response = await fetch(`${import.meta.env.VITE_API_BASE}${secureImageUrl}`, {
                  credentials: "include",
                  headers: { Accept: "image/*" },
                });
                const errorText = await response.text();
                console.error(`Image load failed: ${import.meta.env.VITE_API_BASE}${secureImageUrl}, Status: ${response.status} ${response.statusText}, Response: ${errorText}`);
              } catch (err) {
                console.error(`Image load error: ${err.message}`);
              }
              onClose();
              alert("Impossible de charger l'image.");
            }}
          />
          <Button onClick={handleDownload} className="premium-gradient text-black font-medium">
            <Download className="w-4 h-4 mr-2" />
            Télécharger
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ClientDetailsModal({ 
  isOpen, 
  onClose, 
  client 
}: ClientDetailsModalProps) {
  const [isIdentityDialogOpen, setIsIdentityDialogOpen] = useState(false);
  const [isLicenseDialogOpen, setIsLicenseDialogOpen] = useState(false);

  // Split fullName into prenom and nom (assuming fullName is "prenom nom")
  const [prenom, nom] = client.fullName ? client.fullName.split(" ") : ["", ""];
  const displayNom = nom || client.fullName || "N/A";
  const displayPrenom = prenom || "N/A";

  // Create safe filenames by replacing spaces with underscores
  const safeFileName = client.fullName ? client.fullName.replace(/\s+/g, "_") : "unknown";
  const identityFileName = client.identityDocUrl
    ? `identity-${safeFileName}${client.identityDocUrl.substring(client.identityDocUrl.lastIndexOf("."))}`
    : "";
  const licenseFileName = client.licenseUrl
    ? `license-${safeFileName}${client.licenseUrl.substring(client.licenseUrl.lastIndexOf("."))}`
    : "";

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl overflow-y-scroll">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground">
              <UserIcon className="w-5 h-5 text-primary" />
              Détails du client
            </DialogTitle>
            <DialogDescription>
              Profil client complet
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Profile Picture */}
            <div className="flex justify-center">
              <div className="w-24 h-24 bg-gradient-to-br from-primary/20 to-primary/10 rounded-full flex items-center justify-center">
                <UserIcon className="w-12 h-12 text-primary" />
              </div>
            </div>

            {/* Basic Info */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-foreground text-center">
                {displayPrenom} {displayNom}
              </h3>
            </div>

            <Separator />

            {/* Contact Info */}
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-muted/20 rounded-lg">
                <Mail className="w-5 h-5 text-primary" />
                <div>
                  <span className="text-sm font-medium text-muted-foreground block">Email</span>
                  <span className="text-foreground">{client.email}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-muted/20 rounded-lg">
                <Phone className="w-5 h-5 text-primary" />
                <div>
                  <span className="text-sm font-medium text-muted-foreground block">Téléphone</span>
                  <span className="text-foreground">{client.phone}</span>
                </div>
              </div>

              {client.licenseIDNumber && (
                <div className="flex items-center gap-3 p-3 bg-muted/20 rounded-lg">
                  <FileText className="w-5 h-5 text-primary" />
                  <div>
                    <span className="text-sm font-medium text-muted-foreground block">Numéro de permis</span>
                    <span className="text-foreground">{client.licenseIDNumber}</span>
                  </div>
                </div>
              )}
            </div>

            <Separator />

            {/* Documents */}
            {(client.identityDocUrl || client.licenseUrl) && (
              <>
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                    <FileText className="w-5 h-5 text-primary" />
                    Documents
                  </h3>
                  <div className="grid grid-cols-1 gap-4">
                    {client.identityDocUrl && (
                      <div>
                        <span className="text-sm font-medium text-muted-foreground">Document d'identité</span>
                        <p className="text-foreground">
                          <Button
                            variant="link"
                            onClick={() => setIsIdentityDialogOpen(true)}
                            className="p-0 h-auto text-foreground underline"
                          >
                            Voir le document
                          </Button>
                        </p>
                      </div>
                    )}
                    {client.licenseUrl && (
                      <div>
                        <span className="text-sm font-medium text-muted-foreground">Permis de conduire</span>
                        <p className="text-foreground">
                          <Button
                            variant="link"
                            onClick={() => setIsLicenseDialogOpen(true)}
                            className="p-0 h-auto text-foreground underline"
                          >
                            Voir le permis
                          </Button>
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                <Separator />
              </>
            )}

            {/* Account Info */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                Informations du compte
              </h3>
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Client depuis le</span>
                  <p className="text-foreground">
                    {new Date(client.createdAt).toLocaleDateString('fr-FR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>
                <div>
                  <span className="text-sm font-medium text-muted-foreground">ID Client</span>
                  <p className="text-foreground font-mono">#{client._id}</p>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Image Dialogs */}
      {client.identityDocUrl && (
        <ImageDialog
          isOpen={isIdentityDialogOpen}
          onClose={() => setIsIdentityDialogOpen(false)}
          imageUrl={client.identityDocUrl}
          fileName={identityFileName}
        />
      )}
      {client.licenseUrl && (
        <ImageDialog
          isOpen={isLicenseDialogOpen}
          onClose={() => setIsLicenseDialogOpen(false)}
          imageUrl={client.licenseUrl}
          fileName={licenseFileName}
        />
      )}
    </>
  );
}