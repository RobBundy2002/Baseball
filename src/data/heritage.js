// Fictional club archives. Keep these independent of saved seasons and custom rosters.
// The first column is the statehood year, including ratification for the original 13.
// https://2017-2021.state.gov/wp-content/uploads/2020/11/2020-Order-of-Precedence-October-2020.pdf#page=19
const clubs={
  AL:[1819,'Strike true','A furnace crew poured the first home plate from scrap iron.','Fans tap the rail twice on two strikes.','Ring the Anvil','Vulcan Works',4,'Dot Slade'],
  AK:[1959,'Chase the light','Pilots flew nine neighbors to a midnight tournament and came home with a charter.','The bleachers unfurl ribbons of green silk.','Midnight Wings','Polar Air Club',3,'Ned Kalla'],
  AZ:[1912,'Stir the dust','A road crew scratched foul lines into a dry wash outside Phoenix.','Fans spin copper towels at every steal.','Copper Sky','Mesa Union',2,'Luis Pino'],
  AR:[1836,'Turn the bend','Ferry hands painted bases on the landing between crossings.','A steamboat bell sounds for a triple.','Down to the Landing','Delta Ferry Trust',3,'Nina Bell'],
  CA:[1850,'Catch the swell','Lifeguards traded watch shifts for a Sunday nine on the strand.','The right field wave runs all the way back.','Last Ride In','Breakwater Group',5,'Ana Costa'],
  CO:[1876,'Higher still','Lift operators built a summer diamond at the foot of a ski run.','Fans hoot once for every pitching change.','Thin Air','Alpine Lift Co.',1,'Pip Frost'],
  CT:[1788,'Chart a course','Chartmakers used a compass and spare sailcloth to lay out a harbor field.','The upper deck signals safe with white flags.','True Northbound','Nutmeg Chart House',6,'Lee Moore'],
  DE:[1787,'All hands home','A pilot boat crew took on the dock league and won its berth in a playoff.','Captains tip their hats toward the bay.','Blue Watch','Blue Coast Partners',5,'Jan Rhodes'],
  FL:[1845,'Make a wake','A rescue dock benefit game paid for six more and a permanent club.','Children raise foam flippers after a double.','Warm Water Waltz','Gulf Lantern Trust',6,'Cal Cruz'],
  GA:[1788,'Rise in red','An orchard league rebuilt its grandstand with timber saved from a fire.','Fans hold red cards aloft in the final frame.','Embers in Flight','Peach Row Co-op',3,'Ray Dell'],
  HI:[1959,'Crown the crater','A canoe club strung nets behind home plate and hosted the island final.','The first row paddles every runner home.','Sunset Crossing','Island Crew',2,'Mia Kealoha'],
  ID:[1890,'Stand tall','Trail crews cleared a diamond with the same saws they carried into camp.','Fans lift both hands like antlers for a walk.','Sawtooth Echo','Ridge Trail Fund',4,'Sol Reed'],
  IL:[1818,'Hold the line','Bridge builders set their first foul poles on the riverbank.','Steel lunch tins click shut after a save.','Lakefront Steel','Span & Pier',2,'Val Hayes'],
  IN:[1816,'Beat the clock','A pit crew raced the sun to finish its first field before opening night.','A checkered flag greets the leadoff hitter.','Extra Lap','Circle Garage',1,'Bob Ames'],
  IA:[1846,'Raid the rows','A seed merchant lent the club a field on condition the corn stayed in left.','The crowd waves husks at fly balls.','Sails of Gold','Golden Row Union',3,'Ida Pike'],
  KS:[1861,'Ride the wind','Test pilots marked the foul lines along an old airstrip.','Fans fold their programs into paper wings.','Clear for Home','Sunwind Aviation',4,'Art Beck'],
  KY:[1792,'Finish strong','Stable hands leveled a practice paddock to host games after the races.','Fans drum a gallop on the wooden seats.','Backstretch Blue','Lantern Stables',2,'Bea Wood'],
  LA:[1812,'Float on home','A brass band passed the hat for gloves at a Sunday picnic.','The outfield starts a second line after a sweep.','Crescent Stomp','Bayou Brass Society',1,'Remy LeDoux'],
  ME:[1820,'Keep a grip','A winter gear shed became a batting cage for the summer fishing fleet.','Red mitts snap shut at the end of each inning.','Portland Lights','Pine Coast Fleet',5,'Tom Finn'],
  MD:[1788,'Watch the bay','A lighthouse keeper secured a shore field by offering free seats to sailors.','The crowd whistles when a runner takes flight.','Beacon on the Bay','Channel Pilots',4,'Kit Nash'],
  MA:[1788,'Find the harbor','An immigrant social club sold handmade scorebooks to rent a patch of wharf.','The oldest fan in the park rings a ship bell.','Home by Lantern','Beacon Wharf',6,'Sal Russo'],
  MI:[1837,'Drive north','Toolmakers turned a vacant factory lot into a diamond with stadium lights.','A chrome wheel spins above the dugout for runs.','Motor Harbor','Five Lakes Tool',2,'Fran Poe'],
  MN:[1858,'Trust the star','Pond hockey friends spent a spring building a backstop from rink boards.','Fans hold silver stars above the rail.','Northern Glow','Northstar Society',3,'Tess Dahl'],
  MS:[1817,'Dig deeper','Flood cleanup volunteers played on a sandbar until the town found land.','The bleachers stamp out a low rolling beat.','Magnolia Mud','Delta Landing Co.',5,'Mac Hale'],
  MO:[1821,'Take aim','A park archery team traded its targets for bases when the range closed.','The stands draw invisible bows before the payoff pitch.','Under the Span','Gateway Sporting Club',1,'Len Grant'],
  MT:[1889,'Own the sky','A ranch auction raised enough for bats and a bus across the mountains.','Fans sway black pennants at dusk.','Raven Ridge','Skyline Ranch',6,'Jo Vale'],
  NE:[1867,'Run together','Stockyard teams joined forces to bring a traveling all-star nine to Omaha.','The crowd stomps in unison with two aboard.','Dust on the Trail','Sandhill Exchange',4,'Cam Rowe'],
  NV:[1864,'Quick as silver','Night shift dealers booked a sunrise game and filled both stands.','Silver streamers fly for an inside-the-park run.','Neon Dawn','Mirage Hall',2,'Gus Ray'],
  NH:[1788,'Climb again','Stonecutters shaped four granite bases for a charity opener in the foothills.','Fans clap once for each base gained.','Granite Steps','Summit Quarry',3,'Liz Snow'],
  NJ:[1787,'Guard the gate','A train depot derby grew into a team when commuters bought season passes.','Fans punch paper tickets after each strikeout.','Last Express','Garden Rail',5,'Ty Lane'],
  NM:[1912,'Leave a trail','A balloon crew spotted a forgotten field from the air and restored it.','Paper balloons rise on sticks after a homer.','Desert Lift','High Mesa Flyers',4,'Rosa Mora'],
  NY:[1788,'Raise the shield','A chess club drafted a baseball team to challenge its rivals outdoors.','Fans cross their arms in a shield wall on full counts.','Crown of Snow','Queen City Circle',6,'Vic Kent'],
  NC:[1789,'Take flight','Glider builders sold hand-painted wings to pay for the first road trip.','Kids stretch their arms wingwide after doubles.','Carolina Air','Ridge Flight Works',2,'Mae Cole'],
  ND:[1889,'Break the ice','A county fair built a snow fence that doubled as the first outfield wall.','Scarves go overhead for a frozen hitter.','Fargo Thaw','Frostline Grain',1,'Ola Berg'],
  OH:[1803,'Lock it down','River machinists welded bleachers from retired paddlewheel spokes.','The lower deck knocks once for each out.','Riverfront Roll','Buckeye Machine',3,'Roy West'],
  OK:[1907,'Turn it loose','A weather station softball team recruited a local battery and switched sports.','Orange towels spiral above the bullpen.','Red Dirt Sky','Stormglass Trust',5,'June Lee'],
  OR:[1859,'Grow together','Sawmill crews donated a plank apiece to build the first grandstand.','A carved bear gets a new notch for each win.','Cascade Green','Timber Commons',4,'Eli Birch'],
  PA:[1787,'Forge ahead','Three mill teams pooled their strongest lineups for a riverfront challenge.','Fans answer a train horn with three claps.','Molten Gold','Three Rivers Steel',2,'Ed Park'],
  RI:[1790,'Steady as she goes','Model boat racers turned a windswept promenade into a short right field.','A blue lantern swings when the bases fill.','Admiral’s Return','Ocean Lantern Club',9,'Dee Hart'],
  SC:[1788,'Stand in the tide','Marsh guides staked a diamond on dry land behind the boat shed.','Fans stand on one leg for the last out.','Saltgrass Swing','Palmetto Outfitters',3,'Ivy Marsh'],
  SD:[1889,'Shake the ground','A roadshow arrived one player short and left Rapid City with a club.','A bass drum counts the runs home.','Badlands Thunder','Crown Prairie',4,'Joe Clay'],
  TN:[1796,'Hit the high note','Session players booked morning practices between late nights on the radio.','Fans sing the count in harmony.','One More Chorus','Music Row Radio',5,'Lou Key'],
  TX:[1845,'Hook the horizon','A cattle fair staged an exhibition so popular the diamond stayed.','Hats rise above the stands for a walk-off.','Star Over Austin','Horizon Stock Co.',7,'Kay Ford'],
  UT:[1896,'Reach the ridge','Climbers hauled discarded turf up a slope for a mountainside practice field.','Fans echo the batter’s name across both decks.','Beyond the Pass','Wasatch Outfitters',3,'Dan Rock'],
  VT:[1791,'Hold the hill','Maple growers funded a diamond with the first syrup sale of spring.','Wooden spoons rattle against tin pails.','Maple Morning','Green Mountain Guild',2,'Pat May'],
  VA:[1788,'Circle the ridge','Orchard workers laid a foul line along the edge of a winding mountain road.','A falcon kite circles the gate before first pitch.','Overlook Waltz','Blue Ridge Growers',5,'Nell Hunt'],
  WA:[1889,'Sound the call','A ferry league champion stayed on shore to host a permanent summer series.','Fans lift blue scarves in a rolling swell.','Rainline Home','Sound Crossing',1,'Sam Lake'],
  WV:[1863,'Keep rolling','Rail crews leveled a siding and rang a switch bell to start each game.','A whistle travels from left to right field.','Switchyard Turn','Mountain Freight',6,'Cy Moss'],
  WI:[1848,'Roll ashore','Dairy drivers delivered lumber with the milk to finish a lakeside park.','The crowd splashes white towels in waves.','Cream City Sail','Lake Creamery',3,'Ann Fox'],
  WY:[1890,'Ride past dark','A traveling rodeo left its lights behind for the first night game.','Fans swing imaginary lassos at the final strike.','Frontier Moon','High Plains Company',4,'Tex Gray']
}
export const heritage=Object.fromEntries(Object.entries(clubs).map(([id,[year,slogan,story,tradition,song,owner,number,legend]])=>
  [id,{year,slogan,story,tradition,song,owner,number,legend}]))
export const divisions=[
  ['Atlantic','New England','ME NH VT MA RI'],
  ['Atlantic','Harbor','CT NY NJ PA DE'],
  ['Atlantic','Piedmont','MD VA WV NC SC'],
  ['Atlantic','Lakes','MI OH IN IL WI'],
  ['Atlantic','Southeast','KY TN GA FL AL'],
  ['Frontier','Delta','MS LA AR MO OK'],
  ['Frontier','Prairie','MN ND SD NE IA'],
  ['Frontier','Mesa','KS TX NM AZ NV'],
  ['Frontier','Range','CO UT WY ID MT'],
  ['Frontier','Pacific','AK HI WA OR CA']
].map(([conference,name,list])=>({conference,name,clubs:list.split(' ')}))
export const region=id=>divisions.find(d=>d.clubs.includes(id))
export const rivalries=[
  ['VA-NC','Ridge Flight Cup'],['AK-WA','Northern Passage Bell'],['AL-GA','Ember Hammer'],
  ['AZ-NM','Copper Spur'],['AR-LA','Delta Paddle'],['CA-HI','Pacific Crown'],
  ['CO-UT','Summit Axe'],['CT-RI','Lantern Compass'],['DE-MD','Bay Anchor'],
  ['FL-SC','Tidewater Shell'],['ID-MT','Skyline Antler'],['IL-MO','Bridge Shield'],
  ['IN-KY','Finish Line Cup'],['IA-NE','Golden Ear'],['KS-OK','Storm Vane'],
  ['ME-NH','Granite Buoy'],['MA-VT','Maple Bat'],['MI-OH','Motor Rivet'],
  ['MN-WI','Northwoods Star'],['MS-TN','River Reed'],['NV-OR','Silver Pine'],
  ['NJ-NY','Empire Gate'],['ND-SD','Frost Horn'],['PA-WV','Iron Spike'],['TX-WY','Frontier Saddle']
].map(([pair,trophy])=>({clubs:pair.split('-'),trophy}))
export const rivalry=id=>rivalries.find(r=>r.clubs.includes(id))
export const rival=id=>rivalry(id)?.clubs.find(other=>other!==id)
