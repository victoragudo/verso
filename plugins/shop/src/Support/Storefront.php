<?php

namespace Verso\Plugins\Shop\Support;

use App\Verso\Media\ImageUrl;
use App\Verso\Media\Models\Media;
use App\Verso\Media\ResponsiveImages;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Verso\Plugins\Shop\Models\Product;

// Data the public shop views need: product lists, price labels and images.
class Storefront
{
    // Sort orders for product lists, by key.
    public const SORTS = [
        'newest' => 'Newest first',
        'price_asc' => 'Price, low to high',
        'price_desc' => 'Price, high to low',
        'title' => 'Name, A to Z',
    ];

    public function __construct(
        protected Money $money,
        protected ShopSettings $settings,
        protected ResponsiveImages $images,
        protected ImageUrl $imageUrls,
    ) {}

    /**
     * A page of products for the shop page.
     *
     * @return LengthAwarePaginator<int, Product>
     */
    public function paginate(string $sort, int $perPage): LengthAwarePaginator
    {
        return $this->query($sort)->paginate(max(1, $perPage))->withQueryString();
    }

    /**
     * The first products for a product grid.
     *
     * @return Collection<int, Product>
     */
    public function take(string $sort, int $limit): Collection
    {
        return $this->query($sort)->limit(max(1, $limit))->get();
    }

    // One sellable product by its entry slug or id.
    public function find(string $slugOrId): ?Product
    {
        $slugOrId = trim($slugOrId);

        if ($slugOrId === '') {
            return null;
        }

        return Product::query()
            ->sellable()
            ->with(['entry', 'variants'])
            ->whereHas('entry', fn (Builder $entries) => ctype_digit($slugOrId)
                ? $entries->whereKey((int) $slugOrId)
                : $entries->where('slug', $slugOrId))
            ->first();
    }

    // The price text: "€24.00", or "From €18.00" when variants cost different amounts.
    public function priceLabel(Product $product): string
    {
        [$low, $high] = $product->priceRange();
        $price = $this->money->format($low, $this->currency());

        return $low === $high ? $price : 'From '.$price;
    }

    // A price in the shop currency, or in the given one (like the currency of an old order).
    public function format(int $minor, ?string $currency = null): string
    {
        return $this->money->format($minor, $currency ?? $this->currency());
    }

    public function currency(): string
    {
        return $this->settings->currency();
    }

    /**
     * The main image: the featured image of the entry, or the first gallery image.
     *
     * @return array{src: string, srcset: string, sizes: string, width: int|null, height: int|null, alt: string}|null
     */
    public function image(Product $product, string $sizes): ?array
    {
        $featured = $product->entry->meta['featured_image']['mediaId'] ?? null;

        return $this->images->attributes($featured, $sizes)
            ?? $this->images->attributes($product->galleryIds()[0] ?? null, $sizes);
    }

    /**
     * Gallery images with srcset, for the product page.
     *
     * @return list<array{src: string, srcset: string, sizes: string, width: int|null, height: int|null, alt: string}>
     */
    public function gallery(Product $product, string $sizes): array
    {
        return array_values(array_map(
            fn (Media $media): array => $this->imageUrls->attributes($media, $sizes),
            array_filter($product->galleryMedia(), fn (Media $media): bool => $media->isImage()),
        ));
    }

    /** @return Builder<Product> */
    protected function query(string $sort): Builder
    {
        $query = Product::query()
            ->sellable()
            ->with(['entry', 'variants'])
            ->select('shop_products.*')
            ->join('entries', 'entries.id', '=', 'shop_products.entry_id');

        return match ($sort) {
            'price_asc' => $query->orderBy('shop_products.price')->orderBy('entries.title'),
            'price_desc' => $query->orderByDesc('shop_products.price')->orderBy('entries.title'),
            'title' => $query->orderBy('entries.title'),
            default => $query->orderByDesc('entries.published_at')->orderByDesc('shop_products.id'),
        };
    }
}
