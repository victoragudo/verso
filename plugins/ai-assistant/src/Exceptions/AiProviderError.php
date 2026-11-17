<?php

namespace Verso\Plugins\AiAssistant\Exceptions;

// The provider failed, refused or sent an answer we cannot use.
class AiProviderError extends AiException
{
    public function __construct(string $message, protected int $httpStatus = 502)
    {
        parent::__construct($message);
    }

    public static function rejectedKey(): self
    {
        return new self('The provider rejected the API key. Check it on the AI assistant settings page.');
    }

    public static function busy(): self
    {
        return new self('The AI provider is busy right now. Try again in a moment.');
    }

    public static function unreachable(): self
    {
        return new self('Verso could not reach the AI provider. Try again in a moment.');
    }

    public static function timeout(): self
    {
        return new self('The AI provider took too long to answer. Try again with a shorter text.', 504);
    }

    public static function invalidRequest(string $detail): self
    {
        return new self('The AI provider did not accept the request: '.$detail, 422);
    }

    public static function refused(): self
    {
        return new self('The model declined this request. Try different wording.', 422);
    }

    public static function cutOff(): self
    {
        return new self('The answer was cut short. Raise the max tokens setting or send less text.');
    }

    public static function badAnswer(): self
    {
        return new self('The AI provider sent an answer Verso could not read. Try again.');
    }

    public function status(): int
    {
        return $this->httpStatus;
    }
}
