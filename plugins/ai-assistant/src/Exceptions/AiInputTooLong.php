<?php

namespace Verso\Plugins\AiAssistant\Exceptions;

// The text or image is too big to send in one request.
class AiInputTooLong extends AiException
{
    public static function text(int $limit): self
    {
        return new self("The text is too long for the assistant (more than {$limit} characters). Select a shorter part.");
    }

    public static function image(int $bytes): self
    {
        $megabytes = round($bytes / 1024 / 1024, 1);

        return new self("The image is too big for the assistant (more than {$megabytes} MB).");
    }

    public static function segments(int $limit): self
    {
        return new self("The entry has too many text pieces to translate at once (more than {$limit}).");
    }

    public function status(): int
    {
        return 422;
    }
}
