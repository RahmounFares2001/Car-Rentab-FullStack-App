import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Upload, X, Plus, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Car } from '@/types';
import { useUpdateCar } from '@/hooks/apiCalls/useCar';

// Define Zod schema
const carSchema = z.object({
  brand: z.string().min(1, 'La marque est requise'),
  model: z.string().min(1, 'Le modèle est requis'),
  type: z.enum(['economique', 'SUV', 'luxe']),
  pricePerDay: z.number().min(1, 'Le prix doit être supérieur à 1'),
  fuel: z.enum(['essence', 'diesel', 'électrique', 'hybride']),
  seats: z.number().min(1, 'Le nombre de sièges doit être supérieur à 0'),
  transmission: z.enum(['auto', 'manuelle']),
  year: z.number().min(1900, 'L’année doit être valide').max(new Date().getFullYear(), 'L’année ne peut pas être future'),
  quantity: z.number().min(1, 'La quantité doit être supérieure à 0'),
  matriculations: z.array(
    z.object({
      plateNumber: z.string().min(1, 'Le numéro de plaque est requis'),
      status: z.enum(['available', 'rented', 'maintenance']),
      unavailablePeriods: z.array(
        z.object({
          startDate: z.string(),
          endDate: z.string(),
          reservationId: z.string(),
        })
      ).optional().default([]),
    })
  ).min(1, 'Au moins une immatriculation est requise'),
}).refine((data) => data.matriculations.length <= data.quantity, {
  message: 'Le nombre d’immatriculations ne peut pas dépasser la quantité',
  path: ['matriculations'],
});

// Define CarFormData to match Partial<Car>
type CarFormData = {
  brand: string;
  model: string;
  type: 'economique' | 'SUV' | 'luxe';
  pricePerDay: number;
  fuel: 'essence' | 'diesel' | 'électrique' | 'hybride';
  seats: number;
  transmission: 'auto' | 'manuelle';
  year: number;
  quantity: number;
  matriculations: {
    plateNumber: string;
    status: 'available' | 'rented' | 'maintenance';
    unavailablePeriods: {
      startDate: string;
      endDate: string;
      reservationId: string;
    }[];
  }[];
};

interface EditCarFormProps {
  open: boolean;
  onClose: () => void;
  onEdit: (data: Partial<Car>, imageFiles: File[] | null, deletedImageUrls: string[] | null) => void;
  car: Car;
  refetch: () => void;
}

export function EditCarForm({ open, onClose, onEdit, car, refetch }: EditCarFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [imagePreviews, setImagePreviews] = useState<(string | null)[]>(Array(5).fill(null).map((_, i) => car.imageUrls?.[i] || null));
  const [imageFiles, setImageFiles] = useState<(File | null)[]>(Array(5).fill(null));
  const [deletedImageUrls, setDeletedImageUrls] = useState<string[]>([]);
  const { updateCar, error } = useUpdateCar();

  const form = useForm<CarFormData>({
    resolver: zodResolver(carSchema),
    defaultValues: {
      brand: car.brand || '',
      model: car.model || '',
      type: car.type || 'economique',
      pricePerDay: car.pricePerDay || 50,
      fuel: car.fuel || 'essence',
      seats: car.seats || 5,
      transmission: car.transmission || 'auto',
      year: car.year || new Date().getFullYear(),
      quantity: car.matriculations?.length || 1,
      matriculations: car.matriculations?.length > 0
        ? car.matriculations
        : [{ plateNumber: '', status: 'available', unavailablePeriods: [] }],
    },
  });

  const { watch, setValue } = form;
  const matriculations = watch('matriculations');
  const quantity = watch('quantity');

  const handleImageUpload = (index: number, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check file size (1MB = 1,048,576 bytes)
      if (file.size > 1048576) {
        toast.error(`Le fichier ${file.name} dépasse la limite de 1 Mo.`);
        return;
      }
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
      if (!validTypes.includes(file.type)) {
        toast.error('Seuls les fichiers .jpg, .jpeg et .png sont autorisés');
        return;
      }
      const currentImageCount = imagePreviews.filter(p => p !== null).length;
      if (currentImageCount >= 5 && !imagePreviews[index]) {
        toast.error('Maximum 5 images autorisées');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const newPreviews = [...imagePreviews];
        newPreviews[index] = reader.result as string;
        setImagePreviews(newPreviews);
      };
      reader.readAsDataURL(file);
      const newFiles = [...imageFiles];
      newFiles[index] = file;
      setImageFiles(newFiles);

      // If replacing an existing image, add it to deletedImageUrls
      if (car.imageUrls?.[index]) {
        setDeletedImageUrls(prev => [...prev.filter(url => url !== car.imageUrls![index]), car.imageUrls![index]]);
      }
      event.target.value = ''; // Clear the input
    }
  };

  const removeImage = (index: number) => {
    const newPreviews = [...imagePreviews];
    if (car.imageUrls?.[index]) {
      setDeletedImageUrls(prev => [...prev.filter(url => url !== car.imageUrls![index]), car.imageUrls![index]]);
    }
    newPreviews[index] = null;
    setImagePreviews(newPreviews);
    const newFiles = [...imageFiles];
    newFiles[index] = null;
    setImageFiles(newFiles);
  };

  const addMatriculation = () => {
    if (matriculations.length >= quantity) {
      toast.error('Le nombre d’immatriculations ne peut pas dépasser la quantité');
      return;
    }
    setValue('matriculations', [...matriculations, { plateNumber: '', status: 'available', unavailablePeriods: [] }]);
  };

  const removeMatriculation = (index: number) => {
    if (matriculations.length === 1) {
      toast.error('Au moins une immatriculation est requise');
      return;
    }
    setValue('matriculations', matriculations.filter((_, i) => i !== index));
  };

  const handleSubmit = async (data: CarFormData) => {
    setIsSubmitting(true);
    try {
      const validImageFiles = imageFiles.filter((file): file is File => file !== null);
      const totalImages = (car.imageUrls?.length || 0) + validImageFiles.length - (deletedImageUrls?.length || 0);
      if (totalImages > 5) {
        toast.error('Maximum 5 images autorisées');
        return;
      }
      const updateData: Partial<Car> = {
        brand: data.brand,
        model: data.model,
        type: data.type,
        pricePerDay: data.pricePerDay,
        fuel: data.fuel,
        seats: data.seats,
        transmission: data.transmission,
        year: data.year,
        // Do not include quantity in updateData since it's not stored in the DB
        matriculations: data.matriculations.map((m, index) => ({
          plateNumber: m.plateNumber,
          status: m.status,
          unavailablePeriods: car.matriculations?.[index]?.unavailablePeriods || [],
        })),
      };
      await updateCar(car._id!, updateData, validImageFiles.length > 0 ? validImageFiles : null, deletedImageUrls.length > 0 ? deletedImageUrls : null);
      onEdit(updateData, validImageFiles.length > 0 ? validImageFiles : null, deletedImageUrls.length > 0 ? deletedImageUrls : null);
      toast.success('Véhicule modifié avec succès !');
      setIsSubmitting(false);
      refetch();
      onClose();
      form.reset();
      setImagePreviews(Array(5).fill(null));
      setImageFiles(Array(5).fill(null));
      setDeletedImageUrls([]);
    } catch (err: any) {
      const errorMessage = err.message || error || 'Erreur lors de la modification du véhicule';
      toast.error(errorMessage);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="glass-car max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">Modifier le véhicule</DialogTitle>
          <DialogDescription>Modifiez les détails du véhicule ci-dessous.</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="brand"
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
              name="model"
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
                        <SelectItem value="economique">Économique</SelectItem>
                        <SelectItem value="SUV">SUV</SelectItem>
                        <SelectItem value="luxe">Luxe</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="pricePerDay"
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

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="fuel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Carburant</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="essence">Essence</SelectItem>
                        <SelectItem value="diesel">Diesel</SelectItem>
                        <SelectItem value="électrique">Électrique</SelectItem>
                        <SelectItem value="hybride">Hybride</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="seats"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre de sièges</FormLabel>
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
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="transmission"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Transmission</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="auto">Automatique</SelectItem>
                        <SelectItem value="manuelle">Manuelle</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="year"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Année</FormLabel>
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
            </div>

            <FormField
              control={form.control}
              name="quantity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Quantité</FormLabel>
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
              <FormLabel>Immatriculations</FormLabel>
              {matriculations.map((_, index) => (
                <div key={index} className="flex gap-2 items-end">
                  <FormField
                    control={form.control}
                    name={`matriculations.${index}.plateNumber`}
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormLabel>Numéro de plaque {index + 1}</FormLabel>
                        <FormControl>
                          <Input placeholder="123-TUN-456" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`matriculations.${index}.status`}
                    render={({ field }) => (
                      <FormItem className="w-40">
                        <FormLabel>Statut</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="available">Disponible</SelectItem>
                            <SelectItem value="rented">Loué</SelectItem>
                            <SelectItem value="maintenance">Maintenance</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => removeMatriculation(index)}
                    disabled={matriculations.length === 1}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={addMatriculation}
                className="mt-2"
                disabled={matriculations.length >= quantity}
              >
                <Plus className="w-4 h-4 mr-2" />
                Ajouter une immatriculation
              </Button>
            </div>

            <div className="space-y-2">
              <FormLabel>Photos du véhicule (jusqu'à 5, maximum 1 Mo par fichier)</FormLabel>
              <div className="space-y-4">
                {imagePreviews.map((preview, index) => (
                  <div key={index} className="border-2 border-dashed border-border rounded-lg p-4">
                    {preview ? (
                      <div className="relative">
                        <img
                          src={preview.startsWith('data:') ? preview : `${import.meta.env.VITE_API_BASE_PUBLIC}${preview}`}
                          alt={`Aperçu ${index + 1}`}
                          className="w-full h-24 object-cover rounded-lg"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute top-1 right-1"
                          onClick={() => removeImage(index)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <label className="cursor-pointer flex flex-col items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
                        <Upload className="w-8 h-8" />
                        <span>Téléverser la photo {index + 1}</span>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png"
                          onChange={(e) => handleImageUpload(index, e)}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onClose();
                }}
                className="flex-1"
              >
                Annuler
              </Button>
              <Button
                type="submit"
                className="flex-1 premium-gradient text-black font-medium"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8h8a8 8 0 01-8 8 8 8 0 01-8-8z" />
                    </svg>
                    Modification...
                  </span>
                ) : (
                  "Modifier"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}