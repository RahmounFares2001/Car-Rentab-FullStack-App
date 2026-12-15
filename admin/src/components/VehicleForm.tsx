import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Upload, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Car } from "@/types";
import { useCreateCar } from "@/hooks/apiCalls/useCar";

const vehicleSchema = z.object({
  marque: z.string().min(1, "La marque est requise"),
  modele: z.string().min(1, "Le modèle est requis"),
  type: z.enum(["Économique", "SUV", "Luxe"]),
  matriculationStatus: z.enum(["Disponible", "Loué", "Maintenance"]),
  plateNumber: z.string().min(1, "Le numéro d'immatriculation est requis"),
  prixParJour: z.number().min(1, "Le prix doit être supérieur à 0"),
});

type VehicleFormData = z.infer<typeof vehicleSchema>;

interface VehicleFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: Omit<Car, "_id" | "createdAt">) => void;
  vehicle?: Car;
}

export function VehicleForm({ open, onClose, onSubmit, vehicle }: VehicleFormProps) {
  const [imagePreview, setImagePreview] = useState<string | null>(vehicle?.imageUrls?.[0] || null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const { createCar, created, error } = useCreateCar();

  const form = useForm<VehicleFormData>({
    resolver: zodResolver(vehicleSchema),
    defaultValues: {
      marque: vehicle?.brand || "",
      modele: vehicle?.model || "",
      type: vehicle?.type === "economique" ? "Économique" :
            vehicle?.type === "SUV" ? "SUV" :
            vehicle?.type === "luxe" ? "Luxe" : "Économique",
      matriculationStatus: vehicle?.matriculations[0]?.status === "available" ? "Disponible" :
                          vehicle?.matriculations[0]?.status === "rented" ? "Loué" :
                          vehicle?.matriculations[0]?.status === "maintenance" ? "Maintenance" : "Disponible",
      plateNumber: vehicle?.matriculations[0]?.plateNumber || "",
      prixParJour: vehicle?.pricePerDay || 50,
    },
  });

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const validTypes = ["image/jpeg", "image/jpg", "image/png"];
      if (!validTypes.includes(file.type)) {
        toast.error("Seuls les fichiers .jpg, .jpeg et .png sont autorisés");
        return;
      }
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (data: VehicleFormData) => {
    const typeMap: { [key in VehicleFormData['type']]: Car['type'] } = {
      "Économique": "economique",
      "SUV": "SUV",
      "Luxe": "luxe",
    };

    const carData: Omit<Car, '_id' | 'createdAt'> = {
      brand: data.marque,
      model: data.modele,
      type: typeMap[data.type],
      pricePerDay: data.prixParJour,
      matriculations: [{
        plateNumber: data.plateNumber,
        status: data.matriculationStatus === "Disponible" ? "available" :
                data.matriculationStatus === "Loué" ? "rented" : "maintenance",
        unavailablePeriods: [],
      }],
      fuel: "essence", 
      seats: 5, 
      transmission: "auto", 
      year: new Date().getFullYear(), 
      imageUrls: imageFile ? undefined : vehicle?.imageUrls || undefined,
    };

    try {
      if (vehicle !== undefined) {
        onSubmit(carData);
        toast.success("Véhicule modifié avec succès !");
      } else {
        await createCar(carData, imageFile ? [imageFile] : null);
        toast.success("Véhicule créé avec succès !");
      }
      onClose();
      form.reset();
      setImagePreview(null);
      setImageFile(null);
    } catch (err) {
      toast.error(error || "Erreur lors de la création/modification du véhicule");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="glass-car max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            {vehicle ? "Modifier le véhicule" : "Ajouter un véhicule"}
          </DialogTitle>
          <DialogDescription>
            {vehicle
              ? "Modifiez les détails du véhicule ci-dessous."
              : "Remplissez le formulaire pour ajouter un nouveau véhicule."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="marque"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Marque</FormLabel>
                  <FormControl>
                    <Input placeholder="BMW, Mercedes, Audi..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="modele"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Modèle</FormLabel>
                  <FormControl>
                    <Input placeholder="Série 3, Classe C, A4..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="plateNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Numéro d'immatriculation</FormLabel>
                  <FormControl>
                    <Input placeholder="123-456-78" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Économique">Économique</SelectItem>
                        <SelectItem value="SUV">SUV</SelectItem>
                        <SelectItem value="Luxe">Luxe</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="matriculationStatus"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Statut</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Disponible">Disponible</SelectItem>
                        <SelectItem value="Loué">Loué</SelectItem>
                        <SelectItem value="Maintenance">Maintenance</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="prixParJour"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Prix par jour (TND)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      {...field}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-2">
              <FormLabel>Photo du véhicule</FormLabel>
              <div className="border-2 border-dashed border-border rounded-lg p-4">
                {imagePreview ? (
                  <div className="relative">
                    <img
                      src={imagePreview}
                      alt="Aperçu du véhicule"
                      className="w-full h-32 object-cover rounded-lg"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="absolute top-2 right-2"
                      onClick={() => {
                        setImagePreview(null);
                        setImageFile(null);
                      }}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <label className="cursor-pointer flex flex-col items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
                    <Upload className="w-8 h-8" />
                    <span>Cliquez pour téléverser une photo</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button type="button" variant="outline" onClick={onClose} className="flex-1">
                Annuler
              </Button>
              <Button type="submit" className="flex-1 premium-gradient text-black font-medium">
                {vehicle ? "Modifier" : "Ajouter"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}