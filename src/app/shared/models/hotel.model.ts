export interface Hotel {
  _id?: string;
  name: string;
  location: string;
  description: string;
  rating: number;
  imageUrl?: string;
  createdAt?: Date;
  updatedAt?: Date;
};
