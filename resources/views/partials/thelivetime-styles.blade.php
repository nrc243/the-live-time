{{-- resources/views/partials/thelivetime-styles.blade.php --}}
<script>
  (function () {
    const storedTheme = localStorage.getItem('tlt_theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = storedTheme || (prefersDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-bs-theme', theme);
  })();
</script>

<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
<link href="{{ asset('css/airline-loyalty.css') }}?v={{ filemtime(public_path('css/airline-loyalty.css')) }}" rel="stylesheet">
<link href="{{ asset('css/affiliate-picks.css') }}?v={{ filemtime(public_path('css/affiliate-picks.css')) }}" rel="stylesheet">
<link href="{{ asset('css/airport-lounges.css') }}?v={{ filemtime(public_path('css/airport-lounges.css')) }}" rel="stylesheet">
<link href="{{ asset('css/banking-comparison.css') }}?v={{ filemtime(public_path('css/banking-comparison.css')) }}" rel="stylesheet">
