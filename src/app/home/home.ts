import { Component } from '@angular/core';
import { Card } from '../shared/components/card/card';

interface Hotel {
  name: string;
  image: string;
  rating: number;
  address: string;
  city: string;
}

@Component({
  selector: 'app-home',
  imports: [Card],
  standalone: true,
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  hotels: Hotel[] = [
    {
      name: 'Hotel Conchitas',
      image:
        'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=600&q=80',
      rating: 5,
      address: 'Jardines de Santa Monica',
      city: 'Coroico, La Paz - Bolivia',
    },
    {
      name: 'Hotel Conchitas',
      image:
        'https://images.unsplash.com/photo-1464983953574-0892a716854b?auto=format&fit=crop&w=600&q=80',
      rating: 5,
      address: 'Jardines de Santa Monica',
      city: 'Coroico, La Paz - Bolivia',
    },
    {
      name: 'Hotel Conchitas',
      image:
        'https://images.unsplash.com/photo-1502691876148-a84978e59af8?auto=format&fit=crop&w=600&q=80',
      rating: 5,
      address: 'Jardines de Santa Monica',
      city: 'Coroico, La Paz - Bolivia',
    },
    {
      name: 'Hotel Conchitas',
      image:
        'https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=600&q=80',
      rating: 5,
      address: 'Jardines de Santa Monica',
      city: 'Coroico, La Paz - Bolivia',
    },
    {
      name: 'Hotel Conchitas',
      image:
        'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=80',
      rating: 5,
      address: 'Jardines de Santa Monica',
      city: 'Coroico, La Paz - Bolivia',
    },
    {
      name: 'Hotel Conchitas',
      image:
        'https://images.unsplash.com/photo-1465101046530-73398c7f28ca?auto=format&fit=crop&w=600&q=80',
      rating: 5,
      address: 'Jardines de Santa Monica',
      city: 'Coroico, La Paz - Bolivia',
    },
  ];

  onBookHotel(hotel: Hotel) {
    alert(`You selected to book: ${hotel.name}`);
  }
}
