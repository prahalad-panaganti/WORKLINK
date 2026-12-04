package com.worklink.service;

import java.util.List;
import java.util.Map;

/** Skill quiz bank + skill checklists per service type (generated from the original quizzes.js). Answers never leave the server. */
public final class QuizBank {
  private QuizBank() {}

  public record Question(String q, List<String> options, int answer) {}

  public static final int PASS_MARK = 4;
  public static final int MAX_ATTEMPTS_PER_DAY = 3;
  public static final int QUIZ_LENGTH = 6;

  public static final Map<String, List<Question>> QUIZZES = Map.ofEntries(
    Map.entry("Plumbing", List.of(
      new Question("Which tool is normally used to grip and turn threaded metal pipes?", List.of("Claw hammer", "Pipe wrench", "Spirit level", "Wire stripper"), 1),
      new Question("What should you do FIRST before replacing a leaking tap washer?", List.of("Turn off the water supply", "Remove the wall tiles", "Drain the overhead tank", "Apply sealant"), 0),
      new Question("Which tape is wrapped on threaded pipe joints to prevent leaks?", List.of("Masking tape", "Electrical tape", "PTFE (Teflon) tape", "Duct tape"), 2),
      new Question("The U-shaped bend under a sink that holds a little water is called a:", List.of("Gate valve", "Trap (P-trap / U-trap)", "Flush cistern", "Ball cock"), 1),
      new Question("A tap that keeps dripping when fully closed usually has a:", List.of("Blocked drain", "Worn washer or cartridge", "Loose wall plug", "Low tank level"), 1),
      new Question("Which pipe material is made for hot water supply lines?", List.of("Plain PVC drain pipe", "Clay pipe", "CPVC", "Cast iron"), 2))),
    Map.entry("Cleaning", List.of(
      new Question("Bleach must never be mixed with:", List.of("Plain water", "Ammonia-based cleaners", "Baking soda paste", "Dish soap"), 1),
      new Question("When cleaning a room, the best order is:", List.of("Floor first, then ceiling", "Random order", "Top to bottom", "Windows last of all, floor first"), 2),
      new Question("Why use separate cloths for the toilet and the kitchen?", List.of("To save water", "To avoid spreading germs", "To match colours", "To dry faster"), 1),
      new Question("A disinfectant works properly only if it:", List.of("Is wiped off instantly", "Stays on the surface for its contact time", "Is mixed with bleach", "Is applied on a wet floor"), 1),
      new Question("Which is best for streak-free glass cleaning?", List.of("Rough scrub pad", "Dry newspaper only", "Microfibre cloth with glass cleaner", "Wire brush"), 2),
      new Question("When handling strong cleaning chemicals you should wear:", List.of("Gloves", "Sandals only", "Nothing special", "A woollen cap"), 0))),
    Map.entry("Tutoring", List.of(
      new Question("A student does not understand a concept. What is the best next step?", List.of("Repeat the same words louder", "Explain it another way with a simple example", "Skip the topic", "Give a test immediately"), 1),
      new Question("What is 15% of 200?", List.of("15", "20", "30", "35"), 2),
      new Question("A good way to check if a student really understood is to:", List.of("Ask them to explain it back in their own words", "Ask \"got it?\" and move on", "Give extra homework only", "Read the chapter again"), 0),
      new Question("The area of a rectangle 5 cm by 4 cm is:", List.of("9 cm²", "18 cm²", "20 cm²", "25 cm²"), 2),
      new Question("A student gets distracted often. What helps most?", List.of("Scolding", "Short breaks and varied activities", "Longer sessions without breaks", "Ending the class"), 1),
      new Question("Good feedback to a student should be:", List.of("Specific and constructive", "Only negative", "Vague praise", "Given only at exam time"), 0))),
    Map.entry("IT Support", List.of(
      new Question("A computer will not power on. What do you check first?", List.of("Reinstall Windows", "Power cable, socket and switch", "Replace the hard disk", "Update the BIOS"), 1),
      new Question("What does a firewall do?", List.of("Cools the CPU", "Filters network traffic", "Speeds up the monitor", "Stores backups"), 1),
      new Question("Which is the strongest password?", List.of("password123", "your name + birth year", "A long mix of letters, numbers and symbols", "12345678"), 2),
      new Question("Before reinstalling an operating system you should:", List.of("Back up the user's data", "Delete all files first", "Unplug the keyboard", "Change the wallpaper"), 0),
      new Question("An email asks you to click a link and enter your bank password. This is:", List.of("A normal bank process", "Phishing", "A software update", "A Wi-Fi feature"), 1),
      new Question("RAM is used for:", List.of("Permanent file storage", "Temporary memory for running programs", "Connecting to Wi-Fi", "Cooling"), 1))),
    Map.entry("Gardening", List.of(
      new Question("Which nutrient mainly promotes green, leafy growth?", List.of("Nitrogen", "Calcium", "Iron", "Sodium"), 0),
      new Question("The best time to water most plants is:", List.of("Noon in strong sun", "Early morning or evening", "Only at midnight", "Only when it rains"), 1),
      new Question("Yellowing leaves with constantly soggy soil usually mean:", List.of("Too little sunlight only", "Overwatering", "Too much fertiliser", "Cold wind"), 1),
      new Question("Pruning is done to:", List.of("Kill the plant", "Remove dead growth and encourage healthy growth", "Make soil acidic", "Stop photosynthesis"), 1),
      new Question("Compost is made from:", List.of("Plastic waste", "Decomposed organic waste", "Sand and cement", "Chemical paint"), 1),
      new Question("A pot used for plants must have:", List.of("No holes at all", "Drainage holes", "A sealed lid", "A metal base"), 1))),
    Map.entry("Electrical", List.of(
      new Question("What should you do before repairing a switchboard?", List.of("Switch off the main supply / MCB and confirm it is dead", "Wear rubber slippers only", "Touch the wire to test it", "Wet the board"), 0),
      new Question("What is the purpose of an MCB?", List.of("Increase voltage", "Automatically cut the supply on overload or short circuit", "Store electricity", "Reduce the bill"), 1),
      new Question("The earth wire is normally coloured:", List.of("Red", "Blue", "Green (or green-yellow)", "Black"), 2),
      new Question("The unit of electrical power is the:", List.of("Ampere", "Volt", "Ohm", "Watt"), 3),
      new Question("Which tool checks if a wire is live?", List.of("Voltage tester", "Spirit level", "Pipe wrench", "Tape measure"), 0),
      new Question("Why is earthing provided in a house wiring system?", List.of("To make bulbs brighter", "To safely carry fault current to the ground", "To save power", "To reduce noise"), 1))),
    Map.entry("Painting", List.of(
      new Question("Before painting a wall you should:", List.of("Paint directly over cracks", "Clean, fill cracks and sand it smooth", "Wet the wall fully", "Apply the top coat twice"), 1),
      new Question("The main purpose of primer is to:", List.of("Make paint expensive", "Improve adhesion and give an even finish", "Remove old paint", "Thin the paint"), 1),
      new Question("Water-based emulsion paint tools can be cleaned with:", List.of("Water and soap", "Petrol only", "Nothing, throw them away", "Cement"), 0),
      new Question("To protect floors and furniture while painting you use:", List.of("Nothing", "Drop cloth / masking sheets", "Wet newspaper only", "Plastic bags on the wall"), 1),
      new Question("A second coat should be applied:", List.of("Immediately", "After the first coat is completely dry", "The next month", "Before the primer"), 1),
      new Question("Damp patches / seepage on a wall should be:", List.of("Painted over quickly", "Fixed before painting", "Ignored", "Covered with wallpaper"), 1))),
    Map.entry("Moving", List.of(
      new Question("The safe way to lift a heavy box is to:", List.of("Bend your back and pull", "Bend your knees and keep your back straight", "Jerk it up fast", "Lift with one hand"), 1),
      new Question("In a box, the heaviest items should go:", List.of("On top", "At the bottom", "Anywhere", "Loose outside"), 1),
      new Question("Fragile items such as glasses should be:", List.of("Stacked bare", "Wrapped in padding and labelled \"Fragile\"", "Thrown in a bag", "Put in the heaviest box"), 1),
      new Question("Furniture is protected during transport using:", List.of("Blankets or stretch wrap", "Nothing", "Water", "Loose rope only"), 0),
      new Question("Boxes should be labelled with:", List.of("Only a number", "Room and contents", "Nothing", "The driver's name"), 1),
      new Question("Before moving a refrigerator you should:", List.of("Leave food inside", "Empty and defrost it, and transport it upright", "Lay it flat on its door", "Switch it on in the truck"), 1))),
    Map.entry("Appliance Repair", List.of(
      new Question("Before opening any appliance for repair you must:", List.of("Unplug it from the mains", "Keep it running", "Wet the cover", "Remove the label"), 0),
      new Question("A multimeter can measure:", List.of("Only weight", "Voltage, current and resistance", "Only temperature", "Only sound"), 1),
      new Question("A washing machine that will not drain most likely has:", List.of("A blocked drain filter / pump", "A full detergent box", "A loose plug top", "A dirty drum label"), 0),
      new Question("A fridge runs but cools poorly. A sensible first check is:", List.of("Dirty condenser coils or a worn door seal", "The remote battery", "The TV cable", "The water tap"), 0),
      new Question("A fuse is used to:", List.of("Increase current", "Protect the circuit from over-current", "Store power", "Make the appliance faster"), 1),
      new Question("In a ceiling fan, the capacitor mainly helps the motor to:", List.of("Start and run", "Change colour", "Make noise", "Cool the room"), 0))),
    Map.entry("Pest Control", List.of(
      new Question("The first step of a pest-control job should be:", List.of("Spray everywhere", "Inspect to identify the pest and entry points", "Leave food open", "Paint the walls"), 1),
      new Question("Cockroaches usually hide in:", List.of("Bright open areas", "Dark, warm and damp places", "Cold deserts", "Running water"), 1),
      new Question("During chemical treatment you should:", List.of("Keep children and pets away from the treated area", "Let pets roam", "Skip protective gear", "Mix chemicals freely"), 0),
      new Question("Termites mainly feed on:", List.of("Metal", "Plastic", "Wood / cellulose", "Glass"), 2),
      new Question("Stagnant water around a house mainly attracts:", List.of("Mosquito breeding", "Birds only", "Nothing", "Fish"), 0),
      new Question("Pesticide dosage should be:", List.of("As much as possible", "As per the label instructions", "Guessed", "Doubled for speed"), 1))));

  public static final Map<String, List<String>> SKILLS = Map.ofEntries(
    Map.entry("Plumbing", List.of("Pipe leakage repair", "Tap / mixer installation", "Bathroom fitting", "Drain unblocking", "Water tank / motor connection")),
    Map.entry("Cleaning", List.of("Home deep cleaning", "Bathroom & kitchen cleaning", "Sofa / carpet cleaning", "Move-in / move-out cleaning", "Window cleaning")),
    Map.entry("Tutoring", List.of("School maths", "School science", "English / languages", "Exam preparation", "Primary classes")),
    Map.entry("IT Support", List.of("Laptop / PC repair", "Software installation", "Wi-Fi & network setup", "Virus / malware removal", "Data backup & recovery")),
    Map.entry("Gardening", List.of("Lawn maintenance", "Plant care", "Pruning & trimming", "Garden design", "Pest care for plants")),
    Map.entry("Electrical", List.of("Switchboard repair", "House wiring", "Fan / light installation", "Inverter / UPS connection", "MCB / fuse fault finding")),
    Map.entry("Painting", List.of("Interior painting", "Exterior painting", "Wall putty & primer", "Texture / design finishes", "Wood polish")),
    Map.entry("Moving", List.of("Home shifting", "Packing & unpacking", "Furniture dismantling", "Loading & unloading", "Office shifting")),
    Map.entry("Appliance Repair", List.of("Washing machine", "Refrigerator", "Microwave / oven", "Air conditioner", "TV / small appliances")),
    Map.entry("Pest Control", List.of("Cockroach treatment", "Termite treatment", "Mosquito control", "Rodent control", "Bed-bug treatment")));
}
