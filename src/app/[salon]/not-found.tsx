import { Sign } from "@/components/sign";
import { Stage } from "@/components/stage";

export default function SalonNotFound() {
  return (
    <Stage aside={<Sign title="Salon bulunamadı" />}>
      <p className="mt-4 text-lg lg:text-2xl">
        Bu adreste bir salon yok. Salonun size verdiği bağlantıyı kontrol edin.
      </p>
    </Stage>
  );
}
