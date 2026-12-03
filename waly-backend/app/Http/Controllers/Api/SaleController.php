<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreSaleRequest;
use App\Http\Requests\UpdateSaleRequest;
use App\Http\Resources\SaleResource;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleDetail;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class SaleController extends Controller
{
    /**
     * Listar ventas.
     */
    public function index()
    {
        $query = Sale::with(['user', 'details.product'])->latest();

        if (request()->boolean('all')) {
            return SaleResource::collection($query->get());
        }

        return SaleResource::collection($query->paginate(20));
    }

    /**
     * Registrar una nueva venta con sus detalles.
     */
    public function store(StoreSaleRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $productIds = collect($validated['details'])->pluck('product_id');
        if ($productIds->duplicates()->isNotEmpty()) {
            return response()->json([
                'message' => 'No se puede repetir el mismo producto dentro de una misma venta.'
            ], 422);
        }

        $sale = DB::transaction(function () use ($validated) {
            $totalAmount = 0;

            $sale = Sale::create([
                'user_id' => auth()->id(),
                'total_amount' => 0,
            ]);

            foreach ($validated['details'] as $item) {
                $product = Product::lockForUpdate()->findOrFail($item['product_id']);

                if ($product->stock < $item['quantity']) {
                    return response()->json([
                        'message' => "Stock insuficiente para el producto: {$product->name}"
                    ], 422);
                }

                $subtotal = $product->price * $item['quantity'];
                $totalAmount += $subtotal;

                SaleDetail::create([
                    'sale_id' => $sale->id,
                    'product_id' => $product->id,
                    'quantity' => $item['quantity'],
                    'unit_price' => $product->price,
                ]);

                $product->decrement('stock', $item['quantity']);
            }

            $sale->update([
                'total_amount' => $totalAmount,
            ]);

            return $sale->load(['user', 'details.product']);
        });

        if ($sale instanceof JsonResponse) {
            return $sale;
        }

        return response()->json([
            'message' => 'Venta registrada correctamente.',
            'data' => new SaleResource($sale),
        ], 201);
    }

    /**
     * Mostrar una venta específica.
     */
    public function show(Sale $sale): SaleResource
    {
        $sale->load(['user', 'details.product']);

        return new SaleResource($sale);
    }

    /**
     * Actualizar una venta y recalcular stock.
     */
    public function update(UpdateSaleRequest $request, Sale $sale): JsonResponse
    {
        $validated = $request->validated();

        $productIds = collect($validated['details'])->pluck('product_id');
        if ($productIds->duplicates()->isNotEmpty()) {
            return response()->json([
                'message' => 'No se puede repetir el mismo producto dentro de una misma venta.'
            ], 422);
        }

        $updatedSale = DB::transaction(function () use ($validated, $sale) {
            foreach ($sale->details as $detail) {
                if ($detail->product) {
                    $detail->product->increment('stock', $detail->quantity);
                }
            }

            $sale->details()->delete();

            $totalAmount = 0;

            foreach ($validated['details'] as $item) {
                $product = Product::lockForUpdate()->findOrFail($item['product_id']);

                if ($product->stock < $item['quantity']) {
                    return response()->json([
                        'message' => "Stock insuficiente para el producto: {$product->name}"
                    ], 422);
                }

                $subtotal = $product->price * $item['quantity'];
                $totalAmount += $subtotal;

                SaleDetail::create([
                    'sale_id' => $sale->id,
                    'product_id' => $product->id,
                    'quantity' => $item['quantity'],
                    'unit_price' => $product->price,
                ]);

                $product->decrement('stock', $item['quantity']);
            }

            $sale->update([
                'total_amount' => $totalAmount,
            ]);

            return $sale->load(['user', 'details.product']);
        });

        if ($updatedSale instanceof JsonResponse) {
            return $updatedSale;
        }

        return response()->json([
            'message' => 'Venta actualizada correctamente.',
            'data' => new SaleResource($updatedSale),
        ]);
    }

    /**
     * Eliminar una venta y devolver stock.
     */
    public function destroy(Sale $sale): JsonResponse
    {
        DB::transaction(function () use ($sale) {
            foreach ($sale->details as $detail) {
                if ($detail->product) {
                    $detail->product->increment('stock', $detail->quantity);
                }
            }

            $sale->details()->delete();
            $sale->delete();
        });

        return response()->json([
            'message' => 'Venta eliminada correctamente.',
        ]);
    }
}