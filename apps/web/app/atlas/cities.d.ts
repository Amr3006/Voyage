declare module "all-the-cities" {
  type City = {
    cityId: number;
    country: string;
    name: string;
    population: number;
    loc: { coordinates: [number, number] };
  };
  const cities: City[];
  export default cities;
}
