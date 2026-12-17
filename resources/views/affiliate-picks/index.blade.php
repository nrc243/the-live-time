<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-2 border-bottom border-secondary-subtle">
  <div>
    <h1 class="h4 fw-bold mb-0">Affiliate Picks</h1>
    <small class="text-body-secondary">Curated credit cards, travel tools, and apps we actually use</small>
  </div>
  <span class="badge rounded-pill affiliate-pill px-2 py-1">Handpicked Offers</span>
</div>

<div class="row g-3" id="affiliateGrid">
  @foreach ($picks as $pick)
  <div class="col-12 col-md-6 col-xl-4">
    <div class="card h-100 affiliate-card border shadow-sm">
      <div class="card-body p-3 d-flex flex-column gap-2">
        <!-- Top Row: Badge + Category -->
        <div class="d-flex align-items-center justify-content-between gap-2">
          <span class="badge rounded-pill affiliate-pill">{{ $pick->badge ?? 'Top Pick' }}</span>
          <span class="text-body-secondary" style="font-size: 0.72rem;">{{ $pick->category ?? 'Finance' }}</span>
        </div>

        <!-- Identity Row -->
        <div class="d-flex align-items-center gap-2 mt-1">
          @if (!empty($pick->image_url))
          <img src="{{ $pick->image_url }}" alt="{{ $pick->title }}" class="affiliate-thumb rounded-2 p-1 border border-secondary-subtle flex-shrink-0">
          @endif
          <div class="min-w-0">
            <h2 class="h6 fw-bold mb-0 text-truncate">{{ $pick->title }}</h2>
            <div class="text-body-secondary small text-truncate">{{ $pick->subtitle ?? '' }}</div>
          </div>
        </div>

        <!-- Value Hook Box -->
        @if (!empty($pick->highlight))
        <div class="affiliate-highlight-box px-2 py-2 small">
          <span class="fw-semibold text-body">Why click:</span>
          <span class="text-body-secondary">{{ $pick->highlight }}</span>
        </div>
        @endif

        <!-- CTA Footer -->
        <div class="mt-auto pt-2 d-flex flex-column gap-1">
          <a href="{{ $pick->url }}" target="_blank" rel="sponsored noopener noreferrer" class="btn btn-sm btn-affiliate-cta w-100 py-2">
            {{ $pick->cta_label ?? 'View Offer' }} &rarr;
          </a>
          <div class="text-center text-body-secondary" style="font-size: 0.65rem;">
            {{ $pick->note ?? 'Affiliate link · No extra cost to you' }}
          </div>
        </div>
      </div>
    </div>
  </div>
  @endforeach
</div>
