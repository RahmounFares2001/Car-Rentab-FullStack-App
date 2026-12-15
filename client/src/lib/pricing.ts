export function getDiscountPercentage(days: number): number {
  if (days >= 4 && days <= 10) return 5;
  if (days >= 11 && days <= 20) return 10;
  if (days > 20) return 15;
  return 0;
}

export function calculateRentalPrice(days: number, pricePerDay: number): {
  totalPrice: number;
  discount: number;
} {
  const basePrice = days * pricePerDay;
  const discount = getDiscountPercentage(days);
  const totalPrice = basePrice * (1 - discount / 100);
  return { totalPrice, discount };
}
