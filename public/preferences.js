const appearance = (() => {
  const defaults = {
    theme: "system",
    language: "en",
    large: false,
    quiet: false,
    clock: "24",
  };
  const storeKey = "kumari.display.v1";
  const system = matchMedia("(prefers-color-scheme: dark)");
  let prefs = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey));
    for (const k of Object.keys(defaults))
      if (typeof saved?.[k] === typeof defaults[k]) prefs[k] = saved[k];
  } catch {}
  const root = document.documentElement;
  function apply() {
    root.dataset.theme =
      prefs.theme === "system"
        ? system.matches
          ? "dark"
          : "light"
        : prefs.theme;
    root.lang = prefs.language === "ne" ? "ne" : "en";
    root.classList.toggle("large-text", prefs.large);
    root.classList.toggle("quiet", prefs.quiet);
  }
  apply();
  system.addEventListener?.("change", apply);
  function change(key, value) {
    if (key === "reset") prefs = { ...defaults };
    else prefs[key] = value;
    apply();
    let saved = true;
    try {
      localStorage.setItem(storeKey, JSON.stringify(prefs));
    } catch {
      saved = false;
    }
    const password = document.getElementById("access")?.value;
    const group = () =>
      document
        .querySelector('[data-setting="' + key + '"][aria-pressed=true]')
        ?.closest(".segments");
    const index = group()?.style.getPropertyValue("--selected");
    if (u) render();
    else {
      login();
      if (password) document.getElementById("access").value = password;
    }
    document
      .querySelector(
        '[data-setting="' +
          key +
          '"][aria-pressed="true"],[data-setting="' +
          key +
          '"][role="switch"]',
      )
      ?.focus({ preventScroll: true });
    if (index && group()) {
      const next = group(),
        target = next.style.getPropertyValue("--selected");
      next.style.setProperty("--selected", index);
      next.getBoundingClientRect();
      next.style.setProperty("--selected", target);
    }
    if (!saved) toast("Changes apply to this visit only.");
  }
  function segment(key, label, options) {
    const i = options.findIndex(([value]) => prefs[key] === value);
    return `<div class="segments" role="group" aria-label="${label}" style="--choices:${options.length};--selected:${Math.max(0, i)}">${options.map(([value, name, symbol]) => `<button type="button" aria-pressed="${prefs[key] === value}" data-setting="${key}" onclick="appearance.change('${key}','${value}')">${symbol ? icon(symbol) : ""}${name}</button>`).join("")}</div>`;
  }
  const language = () =>
    segment("language", "Language", [
      ["en", "English"],
      ["ne", "नेपाली"],
    ]);
  function toolbar() {
    return `<div class="login-tools">${language()}<button type="button" class="theme-key" title="Change theme" aria-label="Change theme" onclick="appearance.change('theme',document.documentElement.dataset.theme==='light'?'dark':'light')">${icon(root.dataset.theme === "light" ? "moon" : "sun")}</button></div>`;
  }
  function row(symbol, name, control) {
    return `<div class="pref-row"><strong>${icon(symbol)}${name}</strong>${control}</div>`;
  }
  function toggle(key, name) {
    return `<button role="switch" aria-checked="${prefs[key]}" aria-label="${name}" data-setting="${key}" onclick="appearance.change('${key}',${!prefs[key]})"></button>`;
  }
  function panel() {
    const rules = admin() && !u.reviewOnly ? db.Settings[0] : null;
    return `<section class="card prefs"><h3>Display preferences</h3>
      ${row(
        "palette",
        "Theme",
        segment("theme", "Theme", [
          ["light", "Light", "sun"],
          ["dark", "Dark", "moon"],
          ["system", "Device", "monitor"],
        ]),
      )}
      ${row("languages", "Language", language())}
      ${row(
        "clock",
        "Nepal clock",
        segment("clock", "Time format", [
          ["12", "12 hour"],
          ["24", "24 hour"],
        ]),
      )}
      ${row("type", "Larger text", toggle("large", "Larger text"))}
      ${row("accessibility", "Reduce motion", toggle("quiet", "Reduce motion"))}
      <div class="pref-row"><small>Saved in this browser for all accounts.</small>${button("Reset preferences", "appearance.change('reset')", "rotate-ccw", "soft")}</div></section>
      ${
        rules
          ? `<section class="card prefs"><h3>Fleet rules</h3><p>These limits apply to every branch.</p>${Object.keys(
              schema.Settings,
            )
              .map(
                (k) =>
                  `<div class="pair"><span>${title(k)}</span><b>${k === "threshold" ? cash(rules[k]) : fmt(rules[k])}</b></div>`,
              )
              .join(
                "",
              )}${button("Edit fleet rules", "openForm('Settings'," + rules.id + ")", "pencil", "primary wide")}</section>`
          : ""
      }`;
  }
  function clock(stamp) {
    const hour = Number(stamp.slice(11, 13));
    return (
      (prefs.clock === "12"
        ? (hour % 12 || 12) + stamp.slice(13) + (hour < 12 ? " AM" : " PM")
        : stamp.slice(11)) + " NPT"
    );
  }
  return { change, panel, toolbar, clock };
})();

// Translate presentation only. The model, option values and submitted fields stay unchanged.
const nepaliLabels = new Map(
  `Settings=सेटिङहरू
Executive dashboard=कार्यकारी ड्यासबोर्ड
Budget management=बजेट व्यवस्थापन
Audit trail=परिवर्तन अभिलेख
Demo tour=परिचय भ्रमण
Month=महिना
Action=कार्य
New to Kumari Fleet?=कुमारी फ्लिटमा नयाँ हुनुहुन्छ?
Start demo tour=परिचय भ्रमण सुरु गर्नुहोस्
Next=अर्को
Dismiss=बन्द गर्नुहोस्
Exit tour=भ्रमण रोक्नुहोस्
Finish tour=भ्रमण सक्नुहोस्
Operating expenses=सञ्चालन खर्च
Utilization=उपयोग दर
Branch performance=शाखागत कार्यसम्पादन
View budgets=बजेट हेर्नुहोस्
Potential savings=सम्भावित बचत
Where to start=कहाँबाट सुरु गर्ने
Vehicle limits=सवारीको खर्च सीमा
Branch limits=शाखाको खर्च सीमा
Monthly limit=मासिक सीमा
Limit (NPR)=सीमा (रु.)
Set limit=सीमा तोक्नुहोस्
Remove limit=सीमा हटाउनुहोस्
Edit=सम्पादन
Created=सिर्जना
Modified=परिवर्तन
Deleted=हटाइएको
Compare operating expenses and download monthly management reports.=सञ्चालन खर्च तुलना गर्नुहोस् र मासिक प्रतिवेदन डाउनलोड गर्नुहोस्।
Track monthly branch and vehicle limits in NPR.=शाखा र सवारीको मासिक खर्च सीमा हेर्नुहोस्।
Review account activity in Nepal time.=नेपालको समयअनुसार खाताका गतिविधि हेर्नुहोस्।
Choose how this website looks and reads.=वेबसाइटको रूप र भाषा रोज्नुहोस्।
Display preferences=प्रदर्शन सेटिङहरू
Theme=थिम
Change theme=थिम बदल्नुहोस्
Light=उज्यालो
Dark=अँध्यारो
Device=यन्त्रअनुसार
Language=भाषा
Nepal clock=नेपालको समय
Time format=समयको ढाँचा
12 hour=१२ घण्टा
24 hour=२४ घण्टा
Larger text=ठूला अक्षर
Reduce motion=गतिशील प्रभाव घटाउनुहोस्
Saved in this browser for all accounts.=यो ब्राउजरका सबै खाताका लागि सुरक्षित हुन्छ।
Reset preferences=पूर्वनिर्धारित सेटिङमा फर्कनुहोस्
Fleet rules=सवारी व्यवस्थापनका नियम
These limits apply to every branch.=यी सीमा सबै शाखामा लागू हुन्छन्।
Edit fleet rules=नियम सम्पादन गर्नुहोस्
Approval threshold (NPR)=स्वीकृतिको सीमा (रु.)
Expiry warning days=म्याद सकिनुअघि सूचना दिने दिन
Secure overdue margin (minutes)=सुरक्षित ढुवानीको थप समय (मिनेट)
Unpaid ticket alert days=जरिवाना नतिरेको सूचना दिने दिन
Pilot demo=परीक्षण संस्करण
Every journey,=हरेक यात्रा,
accounted for.=पूरा हिसाब।
A clearer view of every vehicle, trip and handover.=हरेक सवारी, यात्रा र हस्तान्तरणको स्पष्ट विवरण।
Welcome back=फेरि स्वागत छ
Choose your role to explore daily fleet operations.=सवारी व्यवस्थापनका लागि आफ्नो भूमिका रोज्नुहोस्।
Driver=चालक
Admin=प्रशासक
Fleet Manager=सवारी व्यवस्थापक
Branch Manager=शाखा प्रबन्धक
Procurement Officer=खरिद अधिकृत
Log trips, fuel and issues=यात्रा, इन्धन र समस्या दर्ता गर्नुहोस्
Manage fleet and approvals=सवारी र स्वीकृति व्यवस्थापन गर्नुहोस्
Manage suppliers and orders=आपूर्तिकर्ता र खरिद आदेश व्यवस्थापन गर्नुहोस्
Account=खाता
Demo account=परीक्षण खाता
Password=पासवर्ड
Enter demo password=परीक्षण पासवर्ड लेख्नुहोस्
Incorrect demo password.=परीक्षण पासवर्ड मिलेन।
Private access key=निजी पहुँच साँचो
Enter your access key=पहुँच साँचो लेख्नुहोस्
Show=देखाउनुहोस्
Hide=लुकाउनुहोस्
Sign in=लग इन गर्नुहोस्
Sign out=बाहिरिनुहोस्
Simulated data only=नमुना तथ्याङ्क मात्र
Pilot workspace=परीक्षण कार्यक्षेत्र
Simulated operational data=नमुना तथ्याङ्क
Simulated pilot workspace=परीक्षण कार्यक्षेत्र
For demonstration=प्रदर्शनका लागि
Menu=मेनु
Home=गृहपृष्ठ
FLEET OPERATIONS=सवारी व्यवस्थापन
Approvals=स्वीकृतिहरू
Notifications=सूचनाहरू
Messages=सन्देशहरू
Live status=हालको अवस्था
Driver map=चालकको नक्सा
KPI dashboard=कार्यसम्पादन ड्यासबोर्ड
Alerts=चेतावनीहरू
Secure movements=सुरक्षित ढुवानी
Vehicles=सवारीहरू
Drivers=चालकहरू
Trips=यात्राहरू
Fuel logs=इन्धन अभिलेख
Issue reports=समस्या प्रतिवेदन
Maintenance=मर्मतसम्भार
Traffic tickets=ट्राफिक जरिवाना
Purchase requests=खरिद अनुरोधहरू
Purchase orders=खरिद आदेशहरू
Suppliers=आपूर्तिकर्ताहरू
Status log=अवस्था अभिलेख
Approvers=स्वीकृतकर्ता
Review decisions, deadlines and fleet alerts. Select an update to open its record.=निर्णय, समयसीमा र चेतावनी हेर्नुहोस्। विवरणका लागि सूचना छान्नुहोस्।
Demo conversations are shared between accounts in this browser only.=परीक्षणका सन्देशहरू यही ब्राउजरका खाताबीच मात्र उपलब्ध छन्।
Send a direct message to a fleet contact.=सम्पर्क व्यक्तिलाई सिधै सन्देश पठाउनुहोस्।
View locations across branches in Nepal.=नेपालका शाखाहरूमा चालकको स्थान हेर्नुहोस्।
See vehicle availability and driver assignments at a glance.=उपलब्ध सवारी र तोकिएका चालक हेर्नुहोस्।
Track distance, cost, utilization and delivery performance.=दूरी, खर्च, उपयोग र आपूर्तिको समीक्षा गर्नुहोस्।
Prioritize the items that need attention across your fleet.=तत्काल ध्यान दिनुपर्ने विषय हेर्नुहोस्।
Review requests and movements waiting for a decision.=निर्णय पर्खिरहेका खरिद र ढुवानी अनुरोध हेर्नुहोस्।
Monitor protected transfers from approval through handover.=स्वीकृतिदेखि हस्तान्तरणसम्म सुरक्षित ढुवानीको अनुगमन गर्नुहोस्।
Keep vehicle details, documents and service dates current.=सवारीको विवरण, कागजात र सर्भिस मिति अद्यावधिक गर्नुहोस्।
Manage driver profiles, assignments and license status.=चालकको विवरण, जिम्मेवारी र अनुमतिपत्र व्यवस्थापन गर्नुहोस्।
Review trip activity, distance and open journeys.=यात्राको विवरण, दूरी र जारी यात्रा हेर्नुहोस्।
Follow fuel usage and receipt records by vehicle.=सवारीअनुसार इन्धन खपत र रसिद हेर्नुहोस्।
Track reported vehicle issues and their resolution.=सवारीका समस्या र समाधान हेर्नुहोस्।
Plan service work and review fleet maintenance spend.=सर्भिसको योजना बनाउनुहोस् र मर्मत खर्च हेर्नुहोस्।
Keep traffic tickets and payment status in view.=ट्राफिक जरिवाना र भुक्तानीको अवस्था हेर्नुहोस्।
Review purchase requests and approval progress.=खरिद अनुरोध र स्वीकृतिको प्रगति हेर्नुहोस्।
Manage supplier orders and delivery follow-up.=खरिद आदेश र सामान प्राप्तिको अनुगमन गर्नुहोस्।
Maintain approved suppliers and contact details.=स्वीकृत आपूर्तिकर्ता र सम्पर्क विवरण राख्नुहोस्।
Review the history of vehicle and driver status changes.=सवारी र चालकको अवस्था परिवर्तनको इतिहास हेर्नुहोस्।
Manage who can approve requests and secure movements.=खरिद र सुरक्षित ढुवानी स्वीकृत गर्ने व्यक्ति तोक्नुहोस्।
All branches=सबै शाखा
All suppliers=सबै आपूर्तिकर्ता
All vehicles=सबै सवारी
All=सबै
Unread=नपढिएका
Mark all read=सबै पढिएको चिन्ह लगाउनुहोस्
Conversations=कुराकानी
Available contacts=उपलब्ध सम्पर्क
New message=नयाँ सन्देश
Message=सन्देश
Write a message…=सन्देश लेख्नुहोस्…
Keep secure amounts and route details out of messages.=सन्देशमा रकम वा मार्गको विवरण नराख्नुहोस्।
Send=पठाउनुहोस्
Read=पढिएको
Sent=पठाइएको
Back=फर्कनुहोस्
Save=सुरक्षित गर्नुहोस्
Cancel=रद्द गर्नुहोस्
Details=विवरण
Approve=स्वीकृत गर्नुहोस्
Reject=अस्वीकार गर्नुहोस्
Comment=टिप्पणी
Approve purchase?=खरिद स्वीकृत गर्ने?
Reject purchase?=खरिद अस्वीकार गर्ने?
Approve secure movement?=सुरक्षित ढुवानी स्वीकृत गर्ने?
Reject secure movement?=सुरक्षित ढुवानी अस्वीकार गर्ने?
Confirm approval=स्वीकृति पुष्टि गर्नुहोस्
Confirm rejection=अस्वीकृति पुष्टि गर्नुहोस्
No decisions pending.=कुनै निर्णय बाँकी छैन।
Recent trips=हालका यात्रा
Regular=नियमित
Secure=सुरक्षित
Secure movement=सुरक्षित ढुवानी
Confirmation photo=पुष्टि फोटो
Incident notes=घटनाको विवरण
Reset filters=फिल्टर हटाउनुहोस्
All dates=सबै मिति
Today & outstanding=आज र बाँकी
Diesel=डिजेल
Petrol=पेट्रोल
Electric=विद्युतीय
Hybrid=हाइब्रिड
Recent decisions=हालका निर्णय
My requests=मेरा अनुरोधहरू
Request secure movement=सुरक्षित ढुवानी अनुरोध
Request purchase=खरिद अनुरोध
Start trip=यात्रा सुरु गर्नुहोस्
End trip=यात्रा सक्नुहोस्
Add fuel=इन्धन भर्नुहोस्
Report a problem=समस्या दर्ता गर्नुहोस्
Add traffic ticket=ट्राफिक जरिवाना दर्ता गर्नुहोस्
Quick look: tires, lights, mirrors, brakes.=टायर, बत्ती, ऐना र ब्रेक जाँच्नुहोस्।
All good, start trip=सबै ठीक छ, यात्रा सुरु गर्नुहोस्
Confirm handover=हस्तान्तरण पुष्टि गर्नुहोस्
Report incident=घटना दर्ता गर्नुहोस्
Select…=छान्नुहोस्…
Select branch…=शाखा छान्नुहोस्…
None available=उपलब्ध छैन
Purpose=उद्देश्य
To=गन्तव्य
From=प्रस्थान स्थल
Site visit=स्थलगत भ्रमण
Cash transfer=नगद ढुवानी
Gold or valuables transfer=सुन वा बहुमूल्य वस्तुको ढुवानी
Staff pickup=कर्मचारी लिन
Office supplies=कार्यालय सामग्री
Document delivery=कागजात पुर्‍याउन
Other=अन्य
Yes=हो
No=होइन
Safe to drive?=चलाउन सुरक्षित छ?
Issue type=समस्याको प्रकार
Issue=समस्या
Type=प्रकार
Flat or damaged tire=पन्चर वा बिग्रेको टायर
Brakes=ब्रेक
Engine=इन्जिन
Electrical=विद्युतीय समस्या
Mirror or glass=ऐना वा सिसा
Body damage=बाहिरी भागमा क्षति
Air conditioning=वातानुकूलन
Warning light=चेतावनी बत्ती
Photo=फोटो
Receipt=रसिद
Receipt photo=रसिदको फोटो
Full tank=पूरै ट्याङ्की
Fuel station=इन्धन पम्प
Price per liter (NPR)=प्रतिलिटर मूल्य (रु.)
Liters=लिटर
Odometer=ओडोमिटर
End odometer (km)=अन्तिम ओडोमिटर (कि.मि.)
End photo=अन्तिम फोटो
Start reading=सुरुको रिडिङ
Violation=उल्लङ्घन
Violation type=उल्लङ्घनको प्रकार
Speeding=तीव्र गति
Illegal parking=निषेधित पार्किङ
Red light or signal=ट्राफिक सङ्केत उल्लङ्घन
No seat belt=सिट बेल्ट नलगाएको
Wrong lane or overtaking=गलत लेन वा ओभरटेक
Missing documents=कागजात नभएको
Fine amount (NPR)=जरिवाना (रु.)
Date=मिति
Time=समय
Location=स्थान
Description=विवरण
Status=अवस्था
Idle=खाली
Driving=चलिरहेको
In Maintenance=मर्मतमा
Open=खुला
Closed=समाप्त
Pending=विचाराधीन
Approved=स्वीकृत
Rejected=अस्वीकृत
Ordered=आदेश जारी
Delivered=बुझाइएको
Cancelled=रद्द
Scheduled=निर्धारित
In Transit=बाटोमा
Incident=घटना
Overdue=समय नाघेको
In Progress=प्रक्रियामा
Resolved=समाधान भएको
Paid=भुक्तानी भएको
Unpaid=भुक्तानी बाँकी
Disputed=विवादित
Low=न्यून
Medium=मध्यम
High=उच्च
Critical=अति गम्भीर
Urgency=प्राथमिकता
Normal=सामान्य
Urgent=अत्यावश्यक
Branch=शाखा
Branch / department=शाखा / विभाग
Vehicle=सवारी
Employee ID=कर्मचारी सङ्केत नं.
Plate number=सवारी नम्बर
Make / model=निर्माता / मोडेल
Year=वर्ष
Fuel=इन्धन
Assigned driver=तोकिएको चालक
Next service date=अर्को सर्भिस मिति
Next service km=अर्को सर्भिस दूरी
Insurance expiry=बीमाको म्याद
Registration expiry=दर्ताको म्याद
Name=नाम
Phone=फोन
Default vehicle=नियमित सवारी
License number=अनुमतिपत्र नम्बर
License expiry=अनुमतिपत्रको म्याद
Employment=रोजगारी अवस्था
Secure transport authorized=सुरक्षित ढुवानी अनुमति
Active=सक्रिय
Inactive=निष्क्रिय
On Leave=बिदामा
Suspended=निलम्बित
Cost (NPR)=खर्च (रु.)
Supplier=आपूर्तिकर्ता
Downtime days=बन्द रहेका दिन
Next date=अर्को मिति
Next due km=अर्को निर्धारित दूरी
Payment date=भुक्तानी मिति
Notes=टिप्पणी
Contact=सम्पर्क व्यक्ति
Email=इमेल
Tax number=कर नम्बर
Category=वर्ग
Item=सामान
Quantity=परिमाण
Estimated amount (NPR)=अनुमानित रकम (रु.)
Preferred supplier=रुचाइएको आपूर्तिकर्ता
Reason=कारण
Attachment=संलग्न फाइल
Approved request=स्वीकृत अनुरोध
Unit price (NPR)=एकाइ मूल्य (रु.)
Expected date=अपेक्षित मिति
Actual date=वास्तविक मिति
Received by=बुझ्ने व्यक्ति
Invoice number=बिल नम्बर
Invoice photo=बिलको फोटो
Delivered on time=समयमै प्राप्त
Record delivery=प्राप्ति दर्ता
Cancel order=आदेश रद्द गर्नुहोस्
Delete record=अभिलेख हटाउनुहोस्
Delete permanently=स्थायी रूपमा हटाउनुहोस्
Reference=सन्दर्भ नम्बर
Value band=मूल्य वर्ग
Planned departure=निर्धारित प्रस्थान
Planned arrival=निर्धारित आगमन
Security guard names=सुरक्षा गार्डको नाम
Approved movement=स्वीकृत ढुवानी
Seal number=सिल नम्बर
Security guard present=सुरक्षा गार्ड उपस्थित
Enter security guard names=सुरक्षा गार्डको नाम लेख्नुहोस्
Confirm the security guard is present=सुरक्षा गार्ड उपस्थित भएको पुष्टि गर्नुहोस्
Route approved=मार्ग स्वीकृत
Cash=नगद
Gold=सुन
Valuables=बहुमूल्य वस्तु
Documents=कागजात
Choose a matching approved movement.=मिल्दो स्वीकृत ढुवानी छान्नुहोस्।
Secure transport authorization required.=सुरक्षित ढुवानीको अनुमति चाहिन्छ।
Use simulated references and bands only. No amounts or routes.=नमुना सन्दर्भ र मूल्य वर्ग मात्र प्रयोग गर्नुहोस्। रकम वा मार्ग नराख्नुहोस्।
Do not include amounts or route details.=रकम वा मार्गको विवरण नराख्नुहोस्।
Type the receiver’s name or attach their confirmation photo.=बुझ्ने व्यक्तिको नाम लेख्नुहोस् वा पुष्टि फोटो राख्नुहोस्।
Cost per km=प्रति कि.मि. खर्च
Distance=दूरी
Full-tank km/L=पूरा ट्याङ्कीमा कि.मि./लिटर
Open trips=जारी यात्रा
Expense mix=खर्चको बाँडफाँट
Expense trend=खर्चको प्रवृत्ति
Daily cost=दैनिक खर्च
Compare vehicles=सवारी तुलना
Filter dashboard=ड्यासबोर्ड फिल्टर
Expense records=खर्च अभिलेख
Vehicle expenses=सवारी खर्च
Vehicle performance=सवारीको कार्यसम्पादन
Driver fines=चालकको जरिवाना
Supplier delivery=आपूर्तिकर्ताको डेलिभरी
Total=जम्मा
Fines=जरिवाना
Export CSV=CSV डाउनलोड
Simulated locations=नमुना स्थान
Completed trip=सम्पन्न यात्रा
Fuel log=इन्धन अभिलेख
Ticket=जरिवाना
Service=सर्भिस
Movement=ढुवानी
Order=खरिद आदेश
Request=अनुरोध
Approver=स्वीकृतकर्ता`
    .split("\n")
    .map((line) => line.split("=")),
);
function translateUI(value) {
  if (document.documentElement.lang !== "ne" || !value) return value;
  const s = value.trim();
  if (!s) return value;
  let t = nepaliLabels.get(s);
  if (!t && s.includes(" · ")) t = s.split(" · ").map(translateUI).join(" · ");
  if (!t && s.endsWith(" (optional)"))
    t = translateUI(s.slice(0, -11)) + " (वैकल्पिक)";
  if (!t && /^(Edit|New) /.test(s)) {
    const [verb, ...words] = s.split(" ");
    const obj = words.join(" ").replace(/^./, (x) => x.toUpperCase());
    if (nepaliLabels.has(obj))
      t =
        verb === "Edit"
          ? translateUI(obj) + " सम्पादन"
          : "नयाँ " + translateUI(obj);
  }
  if (!t)
    t = s
      .replace(/^Requested by /, "अनुरोधकर्ता ")
      .replace(/^Purchase request #/, "खरिद अनुरोध #")
      .replace(/^Hello, /, "नमस्ते, ")
      .replace(/^Employee ID /, "कर्मचारी सङ्केत नं. ")
      .replace(/^(\d+) pending$/, "$1 विचाराधीन")
      .replace(/^(\d+) unread$/, "$1 नपढिएका");
  return value.replace(s, () => t);
}
function localizeUI(container = document.body) {
  if (document.documentElement.lang !== "ne" || !container) return;
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (
      parent.closest(
        "script,style,textarea,svg,.bubble>div,.excerpt,[translate=no]",
      )
    )
      continue;
    const translated = translateUI(node.data);
    if (translated !== node.data) {
      if (parent.tagName === "OPTION" && !parent.hasAttribute("value"))
        parent.value = parent.textContent;
      node.data = translated;
    }
  }
  for (const el of container.querySelectorAll(
    "[placeholder],[aria-label],[title]",
  )) {
    for (const key of ["placeholder", "aria-label", "title"])
      if (el.hasAttribute(key))
        el.setAttribute(key, translateUI(el.getAttribute(key)));
  }
}
