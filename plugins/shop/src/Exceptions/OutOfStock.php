<?php

namespace Verso\Plugins\Shop\Exceptions;

use RuntimeException;

// Thrown when fewer items are in stock than people want to buy.
class OutOfStock extends RuntimeException
{
    public static function for(string $name, int $available): self
    {
        return new self($available > 0
            ? "Only {$available} of \"{$name}\" left in stock."
            : "\"{$name}\" is out of stock.");
    }
}
