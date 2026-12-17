<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-2 border-bottom border-secondary-subtle">
  <div>
    <h1 class="h4 fw-bold mb-0">Airline Loyalty Programmes</h1>
    <small class="text-body-secondary">Compare alliances, transfer partners, and redemption value</small>
  </div>
  <div class="d-flex flex-wrap gap-2">
    <input type="search" id="loyaltySearch" class="form-control form-control-sm" style="width: 210px;" placeholder="Search airline or currency...">
    <select id="allianceFilter" class="form-select form-select-sm" style="width: 145px;">
      <option value="">All Alliances</option>
      <option value="Star Alliance">Star Alliance</option>
      <option value="oneworld">oneworld</option>
      <option value="SkyTeam">SkyTeam</option>
      <option value="Independent">Independent</option>
    </select>
  </div>
</div>

<div class="row g-2" id="loyaltyGrid">
  @foreach ($programmes as $p)
  <div class="col-12 col-md-6 col-xl-4">
    <a href="{{ route('loyalty.show', $p->slug) }}" class="text-decoration-none text-reset">
      <div class="card h-100 loyalty-card border border-secondary-subtle shadow-sm">
        <div class="card-body p-2 px-3 d-flex flex-column gap-2">
          <div class="d-flex align-items-center justify-content-between gap-2">
            <div class="d-flex align-items-center gap-2 min-w-0">
              <img src="{{ $p->logo_url }}" alt="{{ $p->name }}" class="rounded-1 flex-shrink-0 bg-white p-1" style="width: 30px; height: 30px; object-fit: contain;">
              <div class="min-w-0">
                <div class="fw-semibold text-truncate small">{{ $p->name }}</div>
                <div class="text-body-secondary" style="font-size: 0.72rem;">{{ $p->currency_name }}</div>
              </div>
            </div>
            <span class="badge rounded-pill flex-shrink-0 loyalty-badge" style="font-size: 0.68rem;">
              {{ $p->alliance ?? 'Independent' }}
            </span>
          </div>

          <div class="d-flex justify-content-between text-center rounded-2 py-1 px-2 loyalty-metric-strip">
            <div>
              <div class="text-body-secondary" style="font-size: 0.65rem;">Partners</div>
              <div class="fw-semibold small">{{ $p->transfer_partners_count ?? 0 }}</div>
            </div>
            <div class="border-start border-secondary-subtle ps-2">
              <div class="text-body-secondary" style="font-size: 0.65rem;">Est. Value</div>
              <div class="fw-semibold small text-indigo">{{ $p->estimated_value_label ?? '—' }}</div>
            </div>
            <div class="border-start border-secondary-subtle ps-2">
              <div class="text-body-secondary" style="font-size: 0.65rem;">Expiry</div>
              <div class="fw-semibold small">{{ $p->expiry_short ?? '—' }}</div>
            </div>
          </div>
        </div>
      </div>
    </a>
  </div>
  @endforeach
</div>
