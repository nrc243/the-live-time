<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-2 border-bottom border-secondary-subtle">
  <div>
    <h1 class="h4 fw-bold mb-0">Airport Lounge List</h1>
    <small class="text-body-secondary">Browse domestic and international lounges by airport, terminal, and access type</small>
  </div>
  <div class="d-flex flex-wrap gap-2">
    <input type="search" id="loungeSearch" class="form-control form-control-sm" style="width: 200px;" placeholder="Search airport or lounge...">
    <select id="terminalTypeFilter" class="form-select form-select-sm" style="width: 145px;">
      <option value="">All Terminals</option>
      <option value="Domestic">Domestic</option>
      <option value="International">International</option>
    </select>
  </div>
</div>

<div class="row g-3" id="loungeGrid">
  @foreach ($lounges as $lounge)
  <div class="col-12 col-md-6 col-xl-4">
    <a href="{{ route('lounges.show', $lounge->slug) }}" class="text-decoration-none text-reset d-block h-100">
      <div class="card h-100 lounge-card border shadow-sm overflow-hidden">
        <!-- Fixed Aspect-Ratio Media Header -->
        <div class="lounge-media">
          @if (!empty($lounge->image_url))
            <img src="{{ $lounge->image_url }}" alt="{{ $lounge->name }}" loading="lazy">
          @else
            <div class="w-100 h-100 d-flex align-items-center justify-content-center text-body-secondary small">
              {{ $lounge->airport_code ?? 'LOUNGE' }}
            </div>
          @endif
          <span class="lounge-code-badge">{{ $lounge->airport_code ?? 'INT' }}</span>
          <span class="lounge-type-badge">{{ $lounge->type ?? 'Lounge' }}</span>
        </div>

        <!-- Uniform Card Body -->
        <div class="card-body p-3 d-flex flex-column gap-2">
          <h2 class="h6 fw-bold mb-0 lounge-title">{{ $lounge->name }}</h2>

          <div class="lounge-meta-strip px-2 py-1 d-flex justify-content-between align-items-center gap-2 text-body-secondary">
            <span class="text-truncate">{{ $lounge->city ?? '—' }}</span>
            <span class="flex-shrink-0 fw-semibold text-body">{{ $lounge->terminal ?? '—' }}</span>
          </div>

          <!-- Pinned Bottom Row -->
          <div class="mt-auto pt-2 border-top border-secondary-subtle d-flex align-items-center justify-content-between gap-2">
            <span class="badge rounded-pill lounge-chip text-truncate" style="max-width: 68%;">
              {{ $lounge->access_summary ?? 'Card / Priority Pass' }}
            </span>
            <span class="lounge-link flex-shrink-0">Details &rarr;</span>
          </div>
        </div>
      </div>
    </a>
  </div>
  @endforeach
</div>
