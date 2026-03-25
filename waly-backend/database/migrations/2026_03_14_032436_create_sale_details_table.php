<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
   public function up(): void
    {
        Schema::create('sale_details', function (Blueprint $table) {
            $table->id();
            // Relacionamos con la Venta
            $table->foreignId('sale_id')->constrained('sales')->onDelete('cascade');
            // Relacionamos con el Producto
            $table->foreignId('product_id')->constrained('products');
            
            $table->integer('quantity'); // Cuántos frascos llevó
            $table->decimal('unit_price', 8, 2); // Precio al momento de la venta
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('sale_details');
    }
};
