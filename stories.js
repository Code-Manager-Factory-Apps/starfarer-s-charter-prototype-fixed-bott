const scene = (title, prose, choices) => ({ title, prose, choices });

const kepler = [
  scene('The Dock Seal',
    'A brass inspection arm sweeps across your hull and pauses at a patch of mismatched plating. Clerk Oru studies the registry while a queue of freighters waits behind you. “We can make this quick,” she says, “if your papers and your story agree.” The seal she stamps will follow your ship through every Kepler gate.', [
      { label: 'Submit to the full inspection', text: 'Pay the inspection levy and earn the clerk’s respect.', credits: -18, glory: 1, log: 'Kepler Reach: submitted the ship to Clerk Oru’s full inspection.' },
      { label: 'Offer a tidy manifest', text: 'A small fee keeps the line moving.', credits: -8, glory: 0, flags: { cleanManifest: true }, log: 'Kepler Reach: Oru accepted your tidy manifest.' },
      { label: 'Challenge the seal', text: 'Keep your credits, lose standing with the port.', credits: 0, glory: -1, log: 'Kepler Reach: challenged the dock seal and lost standing.' }
    ]),
  scene('A Trader’s Offer',
    'Trader Venn has arranged three sealed crates beneath a sunshade, each carrying a different customs mark. He offers a quick resale if you will carry them past the outer buoy, but the manifest is conspicuously blank. His smile is practiced; the crew watching from his ramp look more tired than dangerous.', [
      { label: 'Buy the marked crate', text: 'Pay now; Venn promises a favor on a later visit.', credits: -24, glory: 0, flags: { vennFavor: true }, log: 'Promise: Trader Venn owes you a favor for buying his marked crate.' },
      { label: 'Expose the blank manifest', text: 'Earn port respect and a modest fee from customs.', credits: 8, glory: 1, log: 'Kepler Reach: reported Venn’s blank manifest to customs.' },
      { label: 'Walk away', text: 'Keep your ship clear of the deal.', credits: 0, glory: 0 }
    ]),
  scene('A Seat for Ilyan',
    'A pilot named Ilyan waits beside a grounded courier skiff, one hand wrapped around a cracked flight badge. Their family is stranded at the next beacon, and the repair yard will not release the skiff without payment. Ilyan asks for passage aboard your ship and offers to work for the ride, eyes fixed on your crew roster.', [
      { label: 'Give Ilyan passage', text: 'Spend credits now; the pilot will answer your call later.', credits: -12, glory: 1, flags: { pilotPassage: true }, log: 'Promise: Ilyan will answer your call after you gave them passage from Kepler Reach.' },
      { label: 'Lend repair money', text: 'Help without taking on another crew member.', credits: -20, glory: 1, flags: { pilotHelped: true }, log: 'Kepler Reach: lent Ilyan repair money for the courier skiff.' },
      { label: 'Decline the request', text: 'Keep your funds and leave the skiff grounded.', credits: 0, glory: 0, log: 'Kepler Reach: declined Ilyan’s request for passage.' }
    ]),
  scene('Raiders in the Dust',
    'A station radio repeats a rumor about raiders shadowing the dust lanes beyond Kepler Reach. The source is anonymous, but the signal carries the cadence of a pilot who has seen trouble. Dockmaster Oru asks whether you will spend time checking the report; Venn quietly says he can sell you the same warning twice.', [
      { label: 'Verify the signal', text: 'Spend fuel credits and gain Glory for a confirmed report.', credits: -10, glory: 2, flags: { raiderReport: true }, log: 'Promise: you will verify the raider report beyond Kepler Reach.' },
      { label: 'Ask Venn for his route notes', text: 'His notes cost less if you bought his crate.', credits: -6, glory: 0, needGlory: 1, flags: { vennRoute: true }, log: 'Kepler Reach: asked Venn for route notes on the raider rumor.' },
      { label: 'Let the rumor pass', text: 'No cost and no claim on the story.', credits: 0, glory: 0 }
    ]),
  scene('The Contract Board',
    'The contract board cycles through three jobs while a clerk checks your ship’s range and crew count. A bounty pays for a raider captain’s capture; a courier run carries a sealed packet to Vespera. Both offers reserve a share of the reward for the pilot who accepts. You can also leave the board untouched and keep your route open.', [
      { label: 'Take the raider bounty', text: 'Accept the job; claim its reward after a victory.', credits: 0, glory: 1, flags: { contract: 'bounty' }, log: 'Bounty accepted at Kepler Reach: capture the raider captain for a later reward.' },
      { label: 'Take the Vespera courier run', text: 'Accept the sealed delivery and its later payment.', credits: 0, glory: 1, flags: { contract: 'courier' }, log: 'Promise: deliver Kepler Reach’s sealed courier packet to Vespera.' },
      { label: 'Decline both jobs', text: 'Keep your schedule and accept no obligation.', credits: 0, glory: 0, log: 'Kepler Reach: declined the bounty and courier contracts.' }
    ])
];

const yard = [
  scene('Hull Price, Yard Price',
    'The Tinker’s Yard foreman taps a dent in your hull and quotes a price for a clean patch. Behind her, a scout frame waits on blocks, tagged with several buyers’ names. She will shave the repair bill if you put your name on the scout queue, though the queue is not a reservation and the metal is still warm.', [
      { label: 'Haggle with the foreman', text: 'Save credits by staking your reputation on the repair.', credits: -10, glory: 1, flags: { discount: true }, log: 'Tinker’s Yard: haggled successfully; scout price reduced to 100 credits.' },
      { label: 'Pay the posted repair rate', text: 'A straightforward repair costs more.', credits: -22, glory: 0, log: 'Tinker’s Yard: paid the posted hull repair rate.' },
      { label: 'Keep the dent', text: 'Spend nothing and make no promises.', credits: 0, glory: 0 }
    ]),
  scene('The Used Gun',
    'Mechanic Sada rolls a used pulse gun onto a padded cart and points out a fresh serial plate. The barrel is sound, though its mount has been rebuilt twice. She offers to fit it for a modest charge if you promise not to blame her when it rattles; the yard’s test range is open for one careful shot.', [
      { label: 'Buy Sada’s rebuilt gun', text: 'Pay for the fitting; your ship gains four firepower.', credits: -16, glory: 0, flags: { gun: true }, log: 'Tinker’s Yard: bought Sada’s used gun; ship firepower increased by 4.' },
      { label: 'Test it before deciding', text: 'Gain Glory for a careful test, without buying.', credits: 0, glory: 1, needGlory: 1, log: 'Tinker’s Yard: tested Sada’s used gun on the range.' },
      { label: 'Pass on the gun', text: 'Keep your credits and current loadout.', credits: 0, glory: 0 }
    ]),
  scene('Salvage Weighed Twice',
    'A salvage broker has sorted your loose plating, cable, and a cracked nav lens into three bins. The lens still carries a faint route imprint, and the broker wants it most. You can sell everything by weight, keep the lens for your chart, or donate the useful metal to a mechanic whose launch is overdue.', [
      { label: 'Sell the salvage lot', text: 'Take the broker’s credits and clear your hold.', credits: 26, glory: 0, flags: { salvageSold: true }, log: 'Tinker’s Yard: sold the salvage lot to the broker.' },
      { label: 'Keep the nav lens', text: 'Trade the sale for route knowledge and standing.', credits: 0, glory: 1, flags: { navLens: true }, log: 'Tinker’s Yard: kept the salvage nav lens for your chart.' },
      { label: 'Donate metal to the mechanic', text: 'Help a yard worker launch their tug.', credits: 0, glory: 2, flags: { mechanicFavor: true }, log: 'Promise: a Tinker’s Yard mechanic owes you a favor for donated salvage.' }
    ]),
  scene('Launch Checks',
    'At the launch gantry, a junior rigger asks you to witness the final checklist before the next shift takes over. The ground straps are connected, the gate is clear, and one warning light flickers only when the wind moves the antenna. Your signed check can protect the crew or put your own name beside their decision.', [
      { label: 'Sign the full safety check', text: 'Spend time and earn the yard crew’s trust.', credits: -4, glory: 2, flags: { launchWitness: true }, log: 'Tinker’s Yard: signed the full launch safety check.' },
      { label: 'Hold launch until repaired', text: 'Pay for the antenna fix and protect the crew.', credits: -12, glory: 1, log: 'Tinker’s Yard: delayed launch until the antenna warning was fixed.' },
      { label: 'Leave the decision to the foreman', text: 'Avoid the cost and responsibility.', credits: 0, glory: 0 }
    ])
];

const vespera = [
  scene('The Quiet Shore',
    'Vespera’s pale shoreline is quiet enough that your landing struts sound loud. A survey marker leans beside a shallow field of glassy stones, each etched by old heat. The local archivist asks you not to disturb the pattern until she records it, while a salvage skiff idles beyond the ridge with its lights turned low.', [
      { label: 'Help map the stone field', text: 'Spend supplies and earn the archivist’s trust.', credits: -8, glory: 2, flags: { vesperaMap: true }, log: 'Vespera: helped the archivist map the glass stone field.' },
      { label: 'Collect a small sample', text: 'Sell a sample and record the discovery.', credits: 12, glory: 1, flags: { vesperaSample: true }, log: 'Vespera: collected and sold a small glass stone sample.' },
      { label: 'Leave the pattern untouched', text: 'Respect the site and move on.', credits: 0, glory: 0, log: 'Vespera: left the quiet shore undisturbed.' }
    ]),
  scene('A Listener at the Beacon',
    'An old beacon keeper has been listening to the same three-note pulse for weeks, convinced it marks a route under the ice shelf. She has no proof, only a careful notebook and a spare receiver. The channel is open for one transmission; a reply could be a welcome signal, an echo, or a claim from someone else.', [
      { label: 'Share your receiver', text: 'Spend credits and help the keeper test the signal.', credits: -6, glory: 2, flags: { beaconTested: true }, log: 'Promise: Vespera’s beacon keeper will share any reply to the pulse.' },
      { label: 'Copy the notebook', text: 'Gain route notes without disturbing the beacon.', credits: 0, glory: 1, flags: { beaconNotes: true }, log: 'Vespera: copied the keeper’s beacon notebook.' },
      { label: 'Do not transmit', text: 'Leave the channel quiet.', credits: 0, glory: 0 }
    ]),
  scene('The Ice Shelf Claim',
    'Two survey crews meet at a narrow ice shelf, each pointing to a different line on a weathered map. Their argument has stayed civil, but both need the same sheltered landing site before the next storm. The archivist asks you to hear each claim, then choose a boundary marker that can be seen from orbit.', [
      { label: 'Set a shared boundary', text: 'Pay for a marker and earn trust from both crews.', credits: -10, glory: 2, flags: { sharedClaim: true }, log: 'Vespera: set a shared boundary marker for both survey crews.' },
      { label: 'Back the first crew', text: 'Gain a quick payment and a lasting ally.', credits: 14, glory: 0, flags: { crewOneAlly: true }, log: 'Vespera: backed the first survey crew’s ice shelf claim.' },
      { label: 'Refuse to arbitrate', text: 'Leave the claim unresolved.', credits: 0, glory: 0 }
    ]),
  scene('A Packet for the Archive',
    'The archivist finds a weather packet tucked inside the beacon cabinet, its survey seal intact and its destination label faded by salt. Its pages hold a year of ice drift readings that could protect the next landing crew. She can preserve the original, copy the useful charts for travelers, or return it to the cabinet without opening the record.', [
      { label: 'Preserve the original', text: 'Earn Glory for keeping the survey record safe.', credits: 0, glory: 2, needGlory: 1, flags: { packetArchived: true }, log: 'Vespera: preserved the sealed weather packet in the archive.' },
      { label: 'Copy charts for travelers', text: 'Spend a little on copies and share the safe routes.', credits: -5, glory: 1, flags: { weatherShared: true }, log: 'Vespera: copied the ice drift charts for future travelers.' },
      { label: 'Return it to the cabinet', text: 'Keep the packet sealed and the archive undisturbed.', credits: 0, glory: 0 }
    ])
];

const encounters = {
  distress: scene('Distress Beacon',
    'A distress beacon pulses from a small craft with one engine dark and its cabin lights dim. The voice on the open channel asks for a tow, then cuts out before giving a name. Your scanner sees no weapons, but the beacon casing is old enough that its emergency code may have been copied by anyone listening.', [
      { label: 'Answer and tow the craft', text: 'Spend credits to help; the rescued crew records your aid.', credits: -14, glory: 2, flags: { distressAid: true }, log: 'Promise: the distress crew will remember your tow and aid.' },
      { label: 'Send a supply pod', text: 'Offer limited help without approaching the beacon.', credits: -6, glory: 1, log: 'Space: sent a supply pod to the distress beacon.' }
    ]),
  trader: scene('Trader Hail',
    'A trader’s hail arrives with a bright sales chime and a cargo list full of ordinary parts. The pilot offers a sealed crate at a price that changes whenever your scanner refreshes. They claim the contents are harmless and say a customer at Vespera will pay more, but they will not open the crate in flight.', [
      { label: 'Buy the sealed crate', text: 'Pay the asking price for a possible later favor.', credits: -18, glory: 0, flags: { traderCrate: true }, log: 'Space: bought the trader’s sealed crate for delivery toward Vespera.' },
      { label: 'Decline and share a route warning', text: 'Gain Glory by warning the trader about raiders.', credits: 0, glory: 1, flags: { warnedTrader: true }, log: 'Space: warned the trader about the Kepler raider rumor.' }
    ]),
  derelict: scene('The Derelict',
    'A silent courier hull tumbles beside a field of slow ice fragments, its registry plate worn blank. One hatch is open and a recorder light still blinks inside. The ship’s power cell could be worth something, but the recorder may hold the last message of a crew whose names have vanished from the hull.', [
      { label: 'Recover the recorder', text: 'Earn Glory for preserving the crew’s last record.', credits: 0, glory: 2, flags: { derelictRecord: true }, log: 'Space: recovered the derelict courier recorder for its lost crew.' },
      { label: 'Take the power cell', text: 'Sell the cell and leave the recorder behind.', credits: 22, glory: 0, flags: { derelictCell: true }, log: 'Space: salvaged the derelict’s power cell.' }
    ])
};

export function cards(id, s) {
  if (id === 'kepler') {
    if (!s?.flags?.pilotPassage) return kepler;
    return [
      ...kepler.slice(0, 3),
      scene('Raiders in the Dust',
        'A station radio repeats a rumor about raiders shadowing the dust lanes beyond Kepler Reach. Ilyan recognizes the voice on the channel from an old courier run and marks a safe approach on your chart. Because of your decision at Kepler Reach … the stranded pilot can turn the rumor into a verified report, and Oru offers a finder’s fee.', [
          { label: 'Verify Ilyan’s report', text: 'Receive the port’s finder’s fee and earn Glory for confirming it.', credits: 12, glory: 2, flags: { raiderReport: true }, log: 'Because of your decision at Kepler Reach … Ilyan verified the raider report; you earned 12 credits and 2 Glory.' },
          { label: 'Ask Venn for his route notes', text: 'His notes cost less if you bought his crate.', credits: -6, glory: 0, needGlory: 1, flags: { vennRoute: true }, log: 'Kepler Reach: asked Venn for route notes on the raider rumor.' },
          { label: 'Let the rumor pass', text: 'No cost and no claim on the story.', credits: 0, glory: 0 }
        ]),
      kepler[4]
    ];
  }
  if (id === 'tinkers') return yard;
  if (id === 'vespera') return vespera;
  return encounters[id] ? [encounters[id]] : [];
}

export function desk(s) {
  const active = s?.flags?.contract;
  const promise = active === 'bounty'
    ? 'The Kepler bounty remains on your promise book; its reward waits for a victory.'
    : active === 'courier'
      ? 'The Kepler courier packet is still due at Vespera; the clerk has kept your place.'
      : 'The board is clear, and the clerk will hold its three offers until you decide.';
  return scene('Kepler Contract Desk',
    `The contract clerk rolls the board toward you and checks the port ledger. ${promise} A bounty pays after a raider victory; the courier payment arrives when its sealed packet reaches Vespera. The clerk can cancel an active promise only if you explain the change to the record.`, [
      { label: 'Take the raider bounty', text: 'Accept a victory reward and a public obligation.', credits: 0, glory: 1, flags: { contract: 'bounty' }, log: 'Bounty accepted at Kepler Reach: capture the raider captain for a later reward.' },
      { label: 'Take the Vespera courier run', text: 'Accept the delivery and its docking reward.', credits: 0, glory: 1, flags: { contract: 'courier' }, log: 'Promise: deliver Kepler Reach’s sealed courier packet to Vespera.' },
      { label: 'Decline or clear the board', text: 'Release any active contract and keep your route open.', credits: 0, glory: 0, flags: { contract: '' }, log: active ? 'Kepler Reach: cleared the active contract at the desk.' : 'Kepler Reach: declined both contracts.' }
    ]);
}
