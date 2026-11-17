{{-- Small public page for confirm and unsubscribe results. --}}
<!doctype html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <title>{{ $title }} - {{ $siteName }}</title>
</head>
<body style="margin:0;padding:48px 16px;background:#fafafa;font-family:Figtree,system-ui,sans-serif;color:#3f3f46">
    <main style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #e4e4e7;border-radius:8px;padding:32px">
        <h1 style="margin:0 0 12px;font-size:22px;color:#18181b">{{ $title }}</h1>
        <p>{{ $message }}</p>
        <p><a href="{{ url('/') }}" style="color:#2563eb">Back to {{ $siteName }}</a></p>
    </main>
</body>
</html>
