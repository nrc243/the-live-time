<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-2 border-bottom border-secondary-subtle">
  <div>
    <h1 class="h4 fw-bold mb-0">Banking Comparison</h1>
    <small class="text-body-secondary">Side-by-side breakdown of key fees, forex charges, and rates</small>
  </div>
  <div class="d-flex flex-wrap gap-2">
    <input type="search" id="bankSearch" class="form-control form-control-sm" style="width: 200px;" placeholder="Search bank or product...">
    <select id="bankCategoryFilter" class="form-select form-select-sm" style="width: 150px;">
      <option value="">All Categories</option>
      <option value="Savings">Savings</option>
      <option value="Credit Card">Credit Card</option>
      <option value="Forex">Forex</option>
    </select>
  </div>
</div>

<div class="row g-3" id="bankGrid">
  @foreach ($items as $item)
  <div class="col-12 col-md-6 col-xl-4">
    <div class="card h-100 bank-card border shadow-sm">
      <div class="card-body p-3 d-flex flex-column gap-3">
        <!-- Header: Logo + Title + Single Tag -->
        <div class="d-flex align-items-start justify-content-between gap-2">
          <div class="d-flex align-items-center gap-2 min-w-0">
            @if (!empty($item->logo_url))
              <img src="{{ $item->logo_url }}" alt="{{ $item->bank_name }}" class="bank-logo-box rounded-2 p-1 border border-secondary-subtle flex-shrink-0">
            @endif
            <div class="min-w-0">
              <div class="text-body-secondary" style="font-size: 0.7rem;">{{ $item->bank_name }}</div>
              <h2 class="h6 fw-bold mb-0 text-truncate">{{ $item->product_name }}</h2>
            </div>
          </div>
          <span class="badge rounded-pill bank-pill flex-shrink-0">{{ $item->category ?? 'Banking' }}</span>
        </div>

        <!-- Flat 3-Metric Row -->
        <div class="bank-metric-grid p-2">
          <div class="row g-0 text-center">
            <div class="col-4 px-1">
              <div class="bank-metric-label text-body-secondary">{{ $item->metric_1_label ?? 'Fee / AMB' }}</div>
              <div class="bank-metric-value text-truncate">{{ $item->metric_1_value ?? '—' }}</div>
            </div>
            <div class="col-4 px-1 border-start border-secondary-subtle">
              <div class="bank-metric-label text-body-secondary">{{ $item->metric_2_label ?? 'Forex' }}</div>
              <div class="bank-metric-value text-truncate">{{ $item->metric_2_value ?? '—' }}</div>
            </div>
            <div class="col-4 px-1 border-start border-secondary-subtle">
              <div class="bank-metric-label text-body-secondary">{{ $item->metric_3_label ?? 'Rate / Yield' }}</div>
              <div class="bank-metric-value text-truncate">{{ $item->metric_3_value ?? '—' }}</div>
            </div>
          </div>
        </div>

        <!-- Short 2-Point Highlights -->
        @if (!empty($item->highlights) && is_array($item->highlights))
        <ul class="bank-bullet-list text-body-secondary">
          @foreach (array_slice($item->highlights, 0, 2) as $point)
            <li>{{ $point }}</li>
          @endforeach
        </ul>
        @endif

        <!-- Pinned Bottom Actions -->
        <div class="mt-auto pt-2 border-top border-secondary-subtle d-flex gap-2">
          <a href="{{ $item->detail_url ?? '#' }}" class="btn btn-sm btn-bank-outline w-100">
            View Details
          </a>
        </div>
      </div>
    </div>
  </div>
  @endforeach
</div>
