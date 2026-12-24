import { Sign } from "@/components/sign";
export default function SalonNotFound() {
  return (
    <main className="mx-auto w-full max-w-lg lg:max-w-5xl flex-1 px-5 pt-8 lg:pt-14 pb-16">
      <Sign title="Salon bulunamadı" />
      <p className="mt-4 text-lg">
        Bu adreste bir salon yok. Salonun size verdiği bağlantıyı kontrol edin.
      </p>
    </main>
  );
}
