<?php

namespace Database\Seeders;

use App\Models\Product;
use Illuminate\Database\Seeder;

class ProductBenefitsSeeder extends Seeder
{
    public function run(): void
    {
        $catalogBenefits = [
            'Emoliente de Limón' => [
                'Rico en vitamina C y antioxidantes cítricos que respaldan las defensas diarias.',
                'Favorece la digestión y ayuda a la hidratación natural del organismo.',
                'Aporta fibra mucilaginosa de la linaza que protege suavemente el estómago.',
            ],
            'Emoliente de Boldo con Uña de Gato' => [
                'El boldo estimula la función biliar y apoya el bienestar hepático y digestivo.',
                'La uña de gato aporta alcaloides con efecto antiinflamatorio e inmunoestimulante.',
                'Ideal para aliviar la sensación de pesadez después de comidas abundantes.',
            ],
            'Emoliente de Flor de Jamaica' => [
                'Concentrado en antocianinas y polifenoles antioxidantes que protegen las células.',
                'Efecto diurético natural que ayuda a reducir la retención de líquidos.',
                'Contribuye al bienestar cardiovascular y al equilibrio de la presión arterial.',
            ],
            'Emoliente de Eucalipto' => [
                'El eucaliptol (cineol) ayuda a despejar y refrescar las vías respiratorias.',
                'Brinda una sensación balsámica que reconforta la garganta en climas fríos.',
                'Propiedades aromáticas y antioxidantes naturales de la hoja de eucalipto.',
            ],
            'Emoliente de Alfalfa' => [
                'Fuente vegetal de clorofila, vitamina K, calcio y minerales esenciales.',
                'Apoya la vitalidad diaria y la depuración natural del organismo.',
                'Favorece el equilibrio digestivo gracias a su aporte de fibra y enzimas vegetales.',
            ],
            'Emoliente de Naranja con Miel' => [
                'Alto aporte de vitamina C y flavonoides cítricos que fortalecen el sistema inmune.',
                'La miel pura de abeja suaviza la garganta y ofrece energía natural sostenida.',
                'Ayuda a mejorar la absorción de hierro y combate la fatiga diaria.',
            ],
            'Emoliente de Mango con Miel' => [
                'Rico en betacarotenos (provitamina A) y vitamina C para la salud visual y de la piel.',
                'Aporta enzimas digestivas naturales y fibra suave que favorecen el tránsito intestinal.',
                'Endulzado con miel de abeja que suma antioxidantes y vitalidad natural.',
            ],
            'Emoliente de Piña con Miel' => [
                'Contiene bromelina, enzima natural que facilita la digestión de las proteínas.',
                'Efecto ligero depurativo y refrescante que ayuda contra la retención de líquidos.',
                'Fuente de manganeso y vitamina C combinada con el aporte energético de la miel.',
            ],
            'Emoliente de Fresa con Miel' => [
                'Rico en vitamina C, ácido elágico y antocianinas de alto poder antioxidante.',
                'Contribuye al cuidado de la piel y a la producción natural de colágeno.',
                'Fruta ligera y refrescante complementada con las propiedades calmantes de la miel.',
            ],
            'Emoliente de Maracuyá con Miel' => [
                'Contiene flavonoides naturales asociados con la relajación y el bienestar.',
                'Excelente fuente de vitaminas A y C que refuerzan las defensas del organismo.',
                'Aporta potasio y antioxidantes naturales junto con la energía suave de la miel.',
            ],
            'Emoliente de Lúcuma con Miel' => [
                'Superfruto andino rico en betacarotenos, niacina (vitamina B3) y minerales.',
                'Aporta carbohidratos complejos y fibra natural para una energía sostenida.',
                'Contribuye al cuidado de la piel y al metabolismo energético junto con la miel pura.',
            ],
            'Emoliente de Arándano con Miel' => [
                'Alto contenido de proantocianidinas que protegen la salud del tracto urinario.',
                'Potente concentrado antioxidante que favorece la memoria y la salud cardiovascular.',
                'Combinado con miel natural para reforzar defensas con un sabor suave y fresco.',
            ],
            'Emoliente Antigripal' => [
                'Doble dosis de vitamina C (naranja y limón) con uña de gato para reforzar defensas.',
                'Eucalipto y miel pura que despejan las vías respiratorias y reconfortan la garganta.',
                'Polen de abeja y boldo que aportan micronutrientes y apoyo en cambios de clima.',
            ],
            'Emoliente Frutipolimiel' => [
                'Cóctel multivitamínico natural con amplio espectro de antioxidantes (vitaminas A, C y B).',
                'Plátano, lúcuma, polen y miel brindan energía completa y recuperación nutricional.',
                'Piña, membrillo y frutas frescas aportan fibra y enzimas que favorecen la digestión.',
            ],
            'Emoliente Power' => [
                'La maca andina y la algarrobina potencian la energía física, la resistencia y el rendimiento.',
                'El cacao natural aporta teobromina, magnesio y flavonoides para el ánimo y la concentración.',
                'Polen y miel de abeja suman aminoácidos, vitaminas y minerales contra el cansancio.',
            ],
        ];

        $updated = 0;
        foreach ($catalogBenefits as $name => $benefits) {
            $count = Product::where('name', $name)->update([
                'benefits' => json_encode($benefits, JSON_UNESCAPED_UNICODE),
            ]);
            $updated += $count;
        }

        $this->command?->info("Beneficios actualizados en {$updated} productos.");
    }
}
