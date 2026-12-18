import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from '../users/user.entity';
import { Room, RoomCategory } from '../rooms/room.entity';
import { Client } from '../clients/client.entity';
import { Booking } from '../bookings/booking.entity';
import { addDaysISO, nightsBetween, todayISO } from '../common/date.utils';

const photo = (id: string, width = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;

const IMG = {
  hero: photo('photo-1566073771259-6a8506099945', 2400),
  maison: photo('photo-1600585154340-be6161a56a0c'),
  experienceOcean: photo('photo-1507525428034-b723cf961d3e', 1400),
  experienceTable: photo('photo-1414235077428-338989a2e8c0', 1400),
  experienceSpa: photo('photo-1544161515-4ab6ce6db874', 1400),
  cta: photo('photo-1520250497591-112f2f40a3f4', 2200),
  ocean: photo('photo-1519046904884-53103b34b206'),
  garden: photo('photo-1598928506311-c55ded91a20c'),
  villa: photo('photo-1542314831-068cd1dbfeeb'),
};

/**
 * Chaque chambre possède sa propre galerie : les visuels ne se répètent pas
 * d'une chambre à l'autre et les trois photos sont différentes.
 */
const GALLERIES: Record<string, [string, string, string]> = {
  '101': [
    'photo-1582719508461-905c673771fd',
    'photo-1571003123894-1f0594d2b5d9',
    'photo-1506929562872-bb421503ef21',
  ],
  '102': [
    'photo-1611892440504-42a792e24d32',
    'photo-1517840901100-8179e982acb7',
    'photo-1571896349842-33c89424de2d',
  ],
  '103': [
    'photo-1590490360182-c33d57733427',
    'photo-1582719478250-c89cae4dc85b',
    'photo-1522771739844-6a9f6d5f14af',
  ],
  '104': [
    'photo-1566665797739-1674de7a421a',
    'photo-1590381105924-c72589b9ef3f',
    'photo-1540518614846-7eded433c457',
  ],
  '201': [
    'photo-1578683010236-d716f9a3f461',
    'photo-1591088398332-8a7791972843',
    'photo-1493809842364-78817add7ffb',
  ],
  '202': [
    'photo-1595576508898-0ad5c879a061',
    'photo-1505693416388-ac5ce068fe85',
    'photo-1554995207-c18c203602cb',
  ],
  '203': [
    'photo-1560448204-e02f11c3d0e2',
    'photo-1522708323590-d24dbb6b0267',
    'photo-1600607687939-ce8a6c25118c',
  ],
  '204': [
    'photo-1560185007-cde436f6a4d0',
    'photo-1616594039964-ae9021a400a0',
    'photo-1616486338812-3dadae4b4ace',
  ],
  '301': [
    'photo-1551882547-ff40c63fe5fa',
    'photo-1540202404-a2f29016b523',
    'photo-1600566753086-00f18fb6b3ea',
  ],
  '302': [
    'photo-1564501049412-61c2a3083791',
    'photo-1572331165267-854da2b10ccc',
    'photo-1484154218962-a197022b5858',
  ],
  '303': [
    'photo-1560200353-ce0a76b1d438',
    'photo-1576013551627-0cc20b96c2a7',
    'photo-1502672260266-1c1ef2d93688',
  ],
  '304': [
    'photo-1567767292278-a4f21aa2d36e',
    'photo-1561501900-3701fa6a0864',
    'photo-1533105079780-92b9be482077',
  ],
};

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly log = new Logger('Seed');

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Room) private readonly rooms: Repository<Room>,
    @InjectRepository(RoomCategory) private readonly categories: Repository<RoomCategory>,
    @InjectRepository(Client) private readonly clients: Repository<Client>,
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
  ) {}

  async onApplicationBootstrap() {
    if (process.env.SEED === 'false') return;
    if ((await this.users.count()) > 0) return;

    this.log.log('Base vide — création du jeu de démonstration ReHo…');
    const pass = await bcrypt.hash('admin1234', 10);
    const passReception = await bcrypt.hash('reception1234', 10);

    await this.users.save([
      this.users.create({
        email: 'admin@reho.bj',
        passwordHash: pass,
        firstName: 'Awa',
        lastName: 'Houngbédji',
        role: 'admin',
      }),
      this.users.create({
        email: 'reception@reho.bj',
        passwordHash: passReception,
        firstName: 'Noé',
        lastName: 'Dossou',
        role: 'receptionist',
      }),
    ]);

    const [ocean, garden, villa] = await this.categories.save([
      this.categories.create({
        slug: 'ocean',
        name: 'Chambres Océan',
        description:
          'Des chambres lumineuses ouvertes sur l’Atlantique, à deux pas de la lagune de Cotonou : lin lavé, bois blond et horizon sans fin.',
        image: IMG.ocean,
        sortOrder: 1,
      }),
      this.categories.create({
        slug: 'jardin',
        name: 'Suites Jardin',
        description:
          'Un salon, une terrasse privative et le murmure des palmiers. Les suites Jardin prolongent la maison vers ses jardins intérieurs, loin de l’agitation de la ville.',
        image: IMG.garden,
        sortOrder: 2,
      }),
      this.categories.create({
        slug: 'villa',
        name: 'Villas ReHo',
        description:
          'Deux chambres, une piscine, un majordome discret. Nos villas sont des maisons dans la maison, pour les séjours qui ne veulent pas finir.',
        image: IMG.villa,
        sortOrder: 3,
      }),
    ]);

    const roomDefs = [
      { number: '101', name: 'Océan 01', category: ocean, price: 240, capacity: 5, size: 32, bed: 'Lit king size', status: 'available' },
      { number: '102', name: 'Océan 02', category: ocean, price: 255, capacity: 5, size: 34, bed: 'Lit king size', status: 'available' },
      { number: '103', name: 'Océan 03', category: ocean, price: 285, capacity: 5, size: 38, bed: 'Lit king + canapé-lit', status: 'available' },
      { number: '104', name: 'Océan 04', category: ocean, price: 240, capacity: 5, size: 32, bed: 'Lit king size', status: 'available' },
      { number: '201', name: 'Jardin 01', category: garden, price: 390, capacity: 5, size: 52, bed: 'Lit king + méridienne', status: 'available' },
      { number: '202', name: 'Jardin 02', category: garden, price: 410, capacity: 5, size: 54, bed: 'Lit king + méridienne', status: 'available' },
      { number: '203', name: 'Jardin 03', category: garden, price: 430, capacity: 5, size: 58, bed: 'Deux lits queen', status: 'available' },
      { number: '204', name: 'Jardin 04', category: garden, price: 430, capacity: 5, size: 58, bed: 'Deux lits queen', status: 'available' },
      { number: '301', name: 'Villa ReHo 01', category: villa, price: 690, capacity: 5, size: 94, bed: 'Deux chambres king', status: 'available' },
      { number: '302', name: 'Villa ReHo 02', category: villa, price: 720, capacity: 5, size: 96, bed: 'Deux chambres king', status: 'available' },
      { number: '303', name: 'Villa ReHo 03', category: villa, price: 780, capacity: 6, size: 112, bed: 'Trois chambres king', status: 'available' },
      { number: '304', name: 'Villa ReHo 04', category: villa, price: 820, capacity: 6, size: 118, bed: 'Trois chambres king', status: 'available' },
    ];

    const descByCat: Record<string, string> = {
      ocean:
        'Une chambre claire ouverte sur l’horizon : lit bas, lin lavé, terrasse privative et le bruit des vagues pour seul réveil. La salle de bain en pierre claire prolonge la lumière du matin. À quelques minutes du centre de Cotonou, mais déjà ailleurs.',
      jardin:
        'Un salon, une méridienne et une terrasse qui s’enfonce dans les palmiers. Les suites Jardin sont des appartements de plain-pied, pensés pour les séjours qui prennent leur temps, entre le chant des oiseaux et la brise du soir.',
      villa:
        'Une maison dans la maison : deux ou trois chambres, un salon ouvert, une piscine privée et un accès direct au jardin. Idéale pour les familles et les longues parenthèses, avec un majordome discret et une cuisine à demeure.',
    };

    const savedRooms: Room[] = [];
    for (const def of roomDefs) {
      savedRooms.push(
        await this.rooms.save(
          this.rooms.create({
            number: def.number,
            name: def.name,
            category: def.category,
            pricePerNight: def.price,
            capacity: def.capacity,
            size: def.size,
            bed: def.bed,
            status: def.status as any,
            description: descByCat[def.category.slug],
            amenities: [
              def.category.slug === 'ocean' ? 'Vue océan' : 'Vue jardin',
              'Climatisation',
              'Wi-Fi fibre',
              'Coffre-fort',
              'Produits de bain',
              'Service en chambre',
              ...(def.category.slug === 'villa' ? ['Piscine privée', 'Majordome'] : []),
            ],
            photos: GALLERIES[def.number].map((id) => photo(id)),
          }),
        ),
      );
    }

    const clientDefs = [
      { firstName: 'Amara', lastName: 'Ndiaye', email: 'amara.ndiaye@example.com', phone: '+229 97 12 09 88', country: 'Bénin' },
      { firstName: 'Julien', lastName: 'Moreau', email: 'julien.moreau@example.com', phone: '+33 6 12 44 87 21', country: 'France' },
      { firstName: 'Sofia', lastName: 'Rossi', email: 'sofia.rossi@example.com', phone: '+39 340 118 22 45', country: 'Italie' },
      { firstName: 'Kwame', lastName: 'Mensah', email: 'kwame.mensah@example.com', phone: '+233 24 761 55 02', country: 'Ghana' },
      { firstName: 'Léa', lastName: 'Fontaine', email: 'lea.fontaine@example.com', phone: '+32 470 22 11 90', country: 'Belgique' },
      { firstName: 'Youssef', lastName: 'El Amrani', email: 'youssef.elamrani@example.com', phone: '+212 661 09 33 12', country: 'Maroc' },
      { firstName: 'Clara', lastName: 'Dubois', email: 'clara.dubois@example.com', phone: '+33 7 88 45 23 10', country: 'France' },
      { firstName: 'Mamadou', lastName: 'Diop', email: 'mamadou.diop@example.com', phone: '+229 96 22 44 17', country: 'Bénin' },
      { firstName: 'Inès', lastName: 'Laurent', email: 'ines.laurent@example.com', phone: '+33 6 90 34 77 01', country: 'France' },
      { firstName: 'Thomas', lastName: 'Girard', email: 'thomas.girard@example.com', phone: '+41 79 204 88 33', country: 'Suisse' },
    ];
    const savedClients = await this.clients.save(
      clientDefs.map((c) =>
        this.clients.create({
          ...c,
          idDocument: 'Passeport ' + Math.floor(1000000 + Math.random() * 8999999),
          notes: '',
        }),
      ),
    );

    const today = todayISO();
    const pick = (n: string) => savedRooms.find((r) => r.number === n)!;
    const bookingDefs = [
      { room: '101', client: 0, in: -1, out: 2, status: 'checked_in', adults: 2, children: 0 },
      { room: '102', client: 1, in: 3, out: 6, status: 'confirmed', adults: 2, children: 0 },
      { room: '103', client: 2, in: -10, out: -7, status: 'completed', adults: 2, children: 1 },
      { room: '201', client: 3, in: -2, out: 0, status: 'checked_in', adults: 2, children: 0 },
      { room: '202', client: 4, in: 1, out: 4, status: 'confirmed', adults: 2, children: 1 },
      { room: '203', client: 5, in: -20, out: -17, status: 'completed', adults: 2, children: 0 },
      { room: '204', client: 6, in: 8, out: 11, status: 'confirmed', adults: 3, children: 1 },
      { room: '301', client: 7, in: -3, out: 3, status: 'checked_in', adults: 4, children: 0 },
      { room: '302', client: 8, in: -15, out: -12, status: 'completed', adults: 2, children: 0 },
      { room: '303', client: 9, in: 14, out: 18, status: 'confirmed', adults: 4, children: 2 },
      { room: '101', client: 2, in: 10, out: 13, status: 'confirmed', adults: 2, children: 0 },
      { room: '201', client: 1, in: 20, out: 23, status: 'confirmed', adults: 2, children: 0 },
      { room: '304', client: 4, in: 2, out: 5, status: 'cancelled', adults: 2, children: 0 },
      { room: '303', client: 0, in: 0, out: 2, status: 'confirmed', adults: 2, children: 0 },
    ];

    let i = 1;
    for (const def of bookingDefs) {
      const room = pick(def.room);
      const checkIn = addDaysISO(today, def.in);
      const checkOut = addDaysISO(today, def.out);
      await this.bookings.save(
        this.bookings.create({
          reference: `RHO-DEMO-${String(i++).padStart(3, '0')}`,
          room,
          client: savedClients[def.client],
          checkIn,
          checkOut,
          status: def.status as any,
          adults: def.adults,
          children: def.children,
          total: nightsBetween(checkIn, checkOut) * room.pricePerNight,
          notes: '',
        }),
      );
    }

    this.log.log(
      `Jeu de démonstration ReHo prêt : ${savedRooms.length} chambres, ${savedClients.length} clients, ${bookingDefs.length} réservations.`,
    );
  }
}
