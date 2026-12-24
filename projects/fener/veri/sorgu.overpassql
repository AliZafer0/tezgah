[out:json][timeout:90];
area["ISO3166-1"="TR"][admin_level=2]->.tr;
(
  nwr["seamark:type"~"^(light_major|light_minor|lighthouse)$"](area.tr);
  nwr["man_made"="lighthouse"](area.tr);
);
out center tags;
