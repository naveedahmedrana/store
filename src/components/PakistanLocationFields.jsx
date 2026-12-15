import { ALL_PAKISTAN_CITIES, PAKISTAN_LOCATIONS, getCitiesForDistrict, getTehsilsForDistrict } from "../data/pakistanLocations";
import { Label, Textarea } from "./ui";

const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

export default function PakistanLocationFields({
  district,
  tehsil,
  city,
  address,
  onDistrictChange,
  onTehsilChange,
  onCityChange,
  onAddressChange,
  errors = {},
  addressRequired = true,
  addressLabel = "Delivery address",
  addressPlaceholder = "Shop / Factory / Street / Area",
  idPrefix = "loc",
}) {
  const tehsils = getTehsilsForDistrict(district);
  const cityOptions = district ? getCitiesForDistrict(district) : ALL_PAKISTAN_CITIES;
  const localCities = district ? cityOptions.slice(0, tehsils.length + 1) : [];
  const otherCities = district ? cityOptions.slice(tehsils.length + 1) : ALL_PAKISTAN_CITIES;
  const hasExactCityOption = !city || cityOptions.includes(city);

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-district`}>District (Pakistan) *</Label>
          <select
            id={`${idPrefix}-district`}
            name="district"
            value={district}
            onChange={(event) => {
              const nextDistrict = event.target.value;
              onDistrictChange(nextDistrict);
              onTehsilChange("");
              if (nextDistrict && (!city || ALL_PAKISTAN_CITIES.includes(city))) {
                onCityChange(nextDistrict);
              }
            }}
            className={selectClass}
            required
          >
            <option value="">Select District</option>
            {PAKISTAN_LOCATIONS.map((group) => (
              <optgroup key={group.province} label={group.province}>
                {group.districts.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {errors.district && <p className="text-xs text-destructive">{errors.district}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-tehsil`}>Tehsil *</Label>
          <select
            id={`${idPrefix}-tehsil`}
            name="tehsil"
            value={tehsil}
            disabled={!district}
            onChange={(event) => {
              const nextTehsil = event.target.value;
              onTehsilChange(nextTehsil);
              if (nextTehsil) {
                onCityChange(nextTehsil);
              }
            }}
            className={selectClass}
            required
          >
            <option value="">{district ? "Select Tehsil" : "Select district first"}</option>
            {tehsils.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          {errors.tehsil && <p className="text-xs text-destructive">{errors.tehsil}</p>}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-city`}>City *</Label>
        <select
          id={`${idPrefix}-city`}
          name="city"
          value={city}
          onChange={(event) => onCityChange(event.target.value)}
          className={selectClass}
          required
        >
          <option value="">Select City</option>
          {!hasExactCityOption && <option value={city}>{city}</option>}
          {district && localCities.length > 0 ? (
            <>
              <optgroup label={`${district} District & Tehsils`}>
                {localCities.map((item) => (
                  <option key={`local-${item}`} value={item}>
                    {item}
                  </option>
                ))}
              </optgroup>
              <optgroup label="All Pakistan Cities">
                {otherCities.map((item) => (
                  <option key={`all-${item}`} value={item}>
                    {item}
                  </option>
                ))}
              </optgroup>
            </>
          ) : (
            ALL_PAKISTAN_CITIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))
          )}
        </select>
        {errors.city && <p className="text-xs text-destructive">{errors.city}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-address`}>
          {addressLabel}
          {addressRequired ? " *" : " (optional for Self Pick)"}
        </Label>
        <Textarea
          id={`${idPrefix}-address`}
          name="address"
          rows={3}
          value={address}
          onChange={(event) => onAddressChange(event.target.value)}
          placeholder={addressPlaceholder}
          required={addressRequired}
        />
        <p className="text-[11px] text-muted-foreground">Type complete address — unlimited characters allowed.</p>
        {errors.address && <p className="text-xs text-destructive">{errors.address}</p>}
      </div>
    </div>
  );
}
