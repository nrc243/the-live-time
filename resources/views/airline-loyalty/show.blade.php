<div class="card border border-secondary-subtle shadow-sm mb-3">
  <div class="card-body p-3">
    <div class="row g-3 align-items-center">
      <div class="col-12 col-md-5 d-flex align-items-center gap-3">
        <img src="{{ $programme->logo_url }}" alt="{{ $programme->name }}" class="rounded-2 bg-white p-2 border border-secondary-subtle flex-shrink-0" style="width: 68px; height: 68px; object-fit: contain;">
        <div>
          <span class="badge rounded-pill loyalty-badge mb-1">{{ $programme->alliance ?? 'Independent' }}</span>
          <h1 class="h4 fw-bold mb-0">{{ $programme->name }}</h1>
          <div class="small text-body-secondary">Currency: <strong class="text-body">{{ $programme->currency_name }}</strong></div>
        </div>
      </div>

      <div class="col-12 col-md-7">
        <div class="row g-2 text-center">
          <div class="col-6 col-sm-3">
            <div class="p-2 rounded-2 loyalty-metric-strip h-100">
              <div class="text-body-secondary" style="font-size: 0.7rem;">Card Partners</div>
              <div class="fw-bold small">{{ $programme->transfer_partners_count ?? 0 }}</div>
            </div>
          </div>
          <div class="col-6 col-sm-3">
            <div class="p-2 rounded-2 loyalty-metric-strip h-100">
              <div class="text-body-secondary" style="font-size: 0.7rem;">Est. Value</div>
              <div class="fw-bold small text-indigo">{{ $programme->estimated_value_label ?? '—' }}</div>
            </div>
          </div>
          <div class="col-6 col-sm-3">
            <div class="p-2 rounded-2 loyalty-metric-strip h-100">
              <div class="text-body-secondary" style="font-size: 0.7rem;">Expiry</div>
              <div class="fw-bold small">{{ $programme->expiry_short ?? '—' }}</div>
            </div>
          </div>
          <div class="col-6 col-sm-3">
            <div class="p-2 rounded-2 loyalty-metric-strip h-100">
              <div class="text-body-secondary" style="font-size: 0.7rem;">Fuel Surcharge</div>
              <div class="fw-bold small">{{ $programme->surcharge_level ?? '—' }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>

<div class="card border border-secondary-subtle shadow-sm">
  <div class="card-header py-2 px-3 d-flex justify-content-between align-items-center bg-transparent">
    <h2 class="h6 fw-bold mb-0">Credit Card Transfer Partners</h2>
    <span class="badge text-bg-secondary">{{ count($partners) }} Cards</span>
  </div>
  <div class="table-responsive">
    <table class="table table-sm table-hover align-middle mb-0 small">
      <thead class="table-light loyalty-table-head">
        <tr>
          <th class="ps-3">Card / Bank</th>
          <th>Transfer Ratio</th>
          <th>Min Transfer</th>
          <th>Transfer Time</th>
          <th class="text-end pe-3">Fee</th>
        </tr>
      </thead>
      <tbody>
        @forelse ($partners as $row)
        <tr>
          <td class="ps-3 fw-semibold">{{ $row->card_name }}</td>
          <td><span class="badge text-bg-primary bg-opacity-10 text-indigo border border-primary-subtle">{{ $row->ratio }}</span></td>
          <td>{{ $row->min_points ?? '—' }}</td>
          <td>{{ $row->transfer_time ?? '—' }}</td>
          <td class="text-end pe-3">{{ $row->fee ?? 'Free' }}</td>
        </tr>
        @empty
        <tr>
          <td colspan="5" class="text-center text-body-secondary py-3">No transfer partners listed yet.</td>
        </tr>
        @endforelse
      </tbody>
    </table>
  </div>
</div>
