import { PAKISTAN_LOCATIONS, getTehsilsForDistrict } from "../data/pakistanLocations";
import { Input, Label } from "./ui";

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
  idPrefix = "loc",
}) {
  const tehsils = getTehsilsForDistrict(district);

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
              if (!city || tehsils.includes(city) || city === district) {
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
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-city`}>City / Town name *</Label>
          <Input
            id={`${idPrefix}-city`}
            name="city"
            value={city}
            onChange={(event) => onCityChange(event.target.value)}
            placeholder="e.g. Faisalabad, Sialkot, Lahore"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-address`}>Address *</Label>
          <Input
            id={`${idPrefix}-address`}
            name="address"
            value={address}
            onChange={(event) => onAddressChange(event.target.value)}
            placeholder="Shop / Factory / Street / Area"
            required
          />
        </div>
      </div>
    </div>
  );
}
