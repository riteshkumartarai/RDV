// Rebuild the catalogue from the provided rate card and labelled sample estimates.
const fs = require('fs');
const series = (prefix, values, labels) => values.map((rupees, i) => ({ id: `${prefix}-${i+1}`, label: labels[i], pricePaise: rupees * 100 }));
const seats = Array.from({length:10}, (_,i)=>`${i+3} seats`);
const bathrooms = n => Array.from({length:n}, (_,i)=>`${i+1} bathroom${i ? 's' : ''}`);
const bhk = (from,to) => Array.from({length:to-from+1}, (_,i)=>`${from+i} BHK`);
const upholsteryNote = 'Removal of paint or ink stains is not covered.';
const bathroomNote = 'Excludes cement and rust stains, cabinet interiors, buckets, mugs, stools, and dismantling or cleaning appliances.';
const homeNote = 'For residential properties with no ongoing renovation.';
const bungalowNote = `${homeNote} Excludes glue or paint stain removal, inaccessible areas, and wet wiping walls and ceilings.`;
const item = (id, group, name, description, icon, variants, note, extra={}) => ({id,group,name,description,icon,variants,note,priceType:'RATE_CARD',samplePricePaise:null,...extra});
const services = [
 item('fabric-sofa','Sofa & upholstery','Fabric sofa cleaning','A thoughtful refresh for your everyday seating.','✦',series('fabric',[399,499,599,699,799,899,999,1099,1199,1299],seats),upholsteryNote),
 item('leather-sofa','Sofa & upholstery','Leather sofa cleaning & polishing','Clean and polish leather seating.','✦',series('leather',[399,499,599,699,799,899,999,1099,1199,1299],seats),upholsteryNote),
 item('sofa-bed','Sofa & upholstery','Sofa cum bed cleaning','Care for versatile seating and sleeping spaces.','✦',series('sofabed',[399,649,899,1149],['1 seat','2 seats','3 seats','4 seats']),upholsteryNote),
 item('carpet','Sofa & upholstery','Carpet cleaning','A deeper clean for carpets of different sizes.','◇',series('carpet',[399,559,799,949,1199],['Extra small · up to 25 sq ft','Small · 25–50 sq ft','Medium · 50–100 sq ft','Large · 100–150 sq ft','Extra large · 150–200 sq ft']),upholsteryNote),
 item('mattress','Sofa & upholstery','Mattress, bed & headboard','Refresh your bedroom essentials.','◇',series('mattress',[249,399,599,449,849],['Fabric headboard','Single mattress','Double mattress','Single bed','Double bed']),upholsteryNote),
 item('recliner','Sofa & upholstery','Recliner & lounge chair','Care for your favourite place to unwind.','◇',series('recliner',[249,449,599],['1 seater','2 seater','3 seater']),upholsteryNote),
 item('weekly-bathroom','Bathroom cleaning','Weekly bathroom cleaning','A weekly cleaning plan, priced per visit.','◌',series('weekly',[249,449,649,849,999],bathrooms(5)),'Weekly subscription pricing is per visit. The team will confirm the schedule; this request does not start a subscription.'),
 item('intense-bathroom','Bathroom cleaning','Intense bathroom cleaning','One-time cleaning for a fresh bathroom.','◌',series('intense',[399,799,1199,1599,1999,2399],bathrooms(6)),bathroomNote),
 item('movein-bathroom','Bathroom cleaning','Move-in bathroom cleaning','A fresh start for your new space.','◌',series('movein',[629,1258,1887,2516,3145,3774],bathrooms(6)),bathroomNote),
 item('unfurnished-apartment','Home deep cleaning','Unfurnished apartment','Deep cleaning for an unfurnished home.','⌂',series('ua',[3199,3499,4299,5499,5999],bhk(1,5)),homeNote),
 item('furnished-apartment','Home deep cleaning','Furnished apartment','Deep cleaning for a lived-in home.','⌂',series('fa',[3499,3899,4899,6199,7299],bhk(1,5)),homeNote),
 item('unfurnished-bungalow','Home deep cleaning','Unfurnished bungalow','Room-by-room care for your bungalow.','⌂',series('ub',[3999,5299,7399,9299],bhk(2,5)),bungalowNote),
 item('furnished-bungalow','Home deep cleaning','Furnished bungalow','A complete refresh for your bungalow.','⌂',series('fb',[4399,5899,7899,9899],bhk(2,5)),bungalowNote),
 item('combo','Home deep cleaning','Bedroom + living room combo','Choose a combination that fits your home.','⌂',series('combo',[2799,3699,4599,5499,6399],['2 bedrooms + 1 living room','3 bedrooms + 1 living room','4 bedrooms + 1 living room','5 bedrooms + 1 living room','6 bedrooms + 1 living room']),'Excludes glue and paint removal, bathroom and balcony cleaning, wet wiping walls and ceilings, emptying cabinets or furniture, chandeliers and false ceilings, and repairs.'),
 item('combo-addons','Home deep cleaning','Combo add-ons','Add these to a bedroom + living room combo.','+',series('addon',[1249,1549,399,399],['Empty kitchen cleaning','Occupied kitchen cleaning','Balcony cleaning','Bathroom cleaning']),'These are add-ons to the bedroom + living room combo.',{requiresService:'combo'}),
];
// These prices are illustrative placeholders, not published RDV rates.
const samplePrices = {pest:1499,interiors:9999,painting:2499,carpentry:799,repairs:499,plumbing:399,electrical:399,facility:5999,housekeeping:1499,security:2999,property:1999,cctv:1499,network:999,'it-support':799,cabling:999,office:2999,'smart-security':1999};
const quote = (id,group,name,description,icon) => item(id,group,name,description,icon,[],'Sample price for planning only. The final price depends on the work and will be confirmed by RDV.',{priceType:'SAMPLE',samplePricePaise:samplePrices[id]*100});
services.push(
 quote('pest','Pest control','Pest control','Help with cockroaches, ants, bed bugs, mosquitoes and flies.','✳'),
 quote('interiors','Interiors & repairs','Interior works','Thoughtful interiors for residential and commercial spaces.','▧'),
 quote('painting','Interiors & repairs','Painting','Painting and finishing for your space.','▧'),
 quote('carpentry','Interiors & repairs','Carpentry','Woodwork, installations and repairs.','▧'),
 quote('repairs','Interiors & repairs','Repairs & maintenance','Help with repairs and routine maintenance.','⚒'),
 quote('plumbing','Interiors & repairs','Plumbing','Plumbing installation and repairs.','⚒'),
 quote('electrical','Interiors & repairs','Electrical services','Electrical work for homes and workplaces.','ϟ'),
 quote('facility','Facility & security','Facility management','Ongoing support for residential and commercial facilities.','▤'),
 quote('housekeeping','Facility & security','Housekeeping & manpower','Housekeeping and manpower support.','▤'),
 quote('security','Facility & security','Security services','Discuss security staffing for your property.','▤'),
 quote('property','Facility & security','Property maintenance','Maintenance support for properties.','▤'),
 quote('cctv','IT & networking','CCTV installation','Camera installation and security setup.','⌘'),
 quote('network','IT & networking','Network & Wi-Fi setup','Internet wiring, network setup and Wi-Fi solutions.','⌘'),
 quote('it-support','IT & networking','IT support & maintenance','Workplace IT support and maintenance.','⌘'),
 quote('cabling','IT & networking','Data & cable management','Structured cabling for your workplace.','⌘'),
 quote('office','IT & networking','Office setup & networking','Workplace setup and office networking.','⌘'),
 quote('smart-security','IT & networking','Smart security solutions','Connected security for your premises.','⌘')
);
fs.writeFileSync('public/catalog.json', JSON.stringify({version:2,visitFeePaise:9900,services},null,2)+'\n');
