package com.worklink.seed;

import com.worklink.model.Provider;
import com.worklink.model.User;
import com.worklink.repo.ProviderRepository;
import com.worklink.repo.UserRepository;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Random;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Seeds 60 approved demo providers (6 per category) on first start, replacing "npm run seed".
 * All demo accounts use the password "password123". Turn off with SEED_DEMO_DATA=false.
 */
@Component
public class DemoDataSeeder implements ApplicationRunner {
  private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);
  private static final String DEMO_DOMAIN = "@worklinkdemo.com";
  private static final List<String> CITIES = List.of("Bengaluru", "Mumbai", "Bengaluru", "Delhi", "Chennai", "Hyderabad");

  private record Service(String type, int minPrice, int maxPrice, String skill) {}

  private static final List<Service> SERVICES = List.of(
      new Service("Plumbing", 20, 40, "leak repairs, pipe fitting, and bathroom installations"),
      new Service("Cleaning", 15, 30, "deep home cleaning, sanitization, and move-out cleaning"),
      new Service("Tutoring", 18, 45, "school-level math, science, and English tutoring"),
      new Service("IT Support", 25, 55, "PC repair, network setup, and software troubleshooting"),
      new Service("Gardening", 15, 28, "lawn care, pruning, and landscape design"),
      new Service("Electrical", 22, 48, "wiring, fixture installation, and safety inspections"),
      new Service("Painting", 18, 35, "interior and exterior painting with clean finishing"),
      new Service("Moving", 20, 38, "packing, loading, and safe furniture transport"),
      new Service("Appliance Repair", 22, 42, "washing machine, fridge, and AC repair"),
      new Service("Pest Control", 20, 36, "termite, rodent, and general pest treatment"));

  private static final List<String> NAMES = List.of(
      "Arjun Mehta", "Priya Sharma", "Rahul Verma", "Sneha Reddy", "Karan Gupta", "Anita Nair",
      "Vikram Singh", "Divya Iyer", "Rohan Kapoor", "Meera Pillai", "Suresh Kumar", "Lakshmi Rao",
      "Aditya Joshi", "Pooja Desai", "Manoj Pandey", "Kavya Menon", "Sanjay Bhat", "Ritu Agarwal",
      "Deepak Chauhan", "Neha Kulkarni", "Ashok Yadav", "Swati Bose", "Vivek Malhotra", "Anjali Krishnan",
      "Nikhil Saxena", "Shreya Das", "Ramesh Iyengar", "Tanvi Shah", "Harish Chandra", "Isha Bhatt",
      "Gopal Krishna", "Radha Subramaniam", "Amit Trivedi", "Sunita Warrier", "Rajesh Nambiar", "Kiran Chopra",
      "Manisha Rathore", "Sameer Ahluwalia", "Preeti Bakshi", "Arvind Menon", "Geeta Sinha", "Naveen Reddy",
      "Bhavna Shetty", "Ravi Prakash", "Aarti Deshmukh", "Yogesh Thakur", "Rekha Balan", "Mahesh Kulkarni",
      "Sonal Jain", "Ajay Bhatia", "Nisha Varma", "Prakash Iyer", "Deepa Ramesh", "Vinay Kumar",
      "Shalini Ghosh", "Anil Kapoor", "Vidya Menon", "Girish Rao", "Payal Mehra", "Tarun Malhotra");

  private final UserRepository users;
  private final ProviderRepository providers;
  private final PasswordEncoder encoder;
  private final boolean enabled;
  private final Random random = new Random();

  public DemoDataSeeder(UserRepository users, ProviderRepository providers, PasswordEncoder encoder,
                        @Value("${worklink.seed-demo-data}") boolean enabled) {
    this.users = users;
    this.providers = providers;
    this.encoder = encoder;
    this.enabled = enabled;
  }

  private int randInt(int min, int max) { return random.nextInt(max - min + 1) + min; }

  @Override
  @Transactional
  public void run(ApplicationArguments args) {
    if (!enabled || users.countByEmailEndingWith(DEMO_DOMAIN) > 0) return;

    String hash = encoder.encode("password123");
    int nameIndex = 0, count = 0;
    for (Service s : SERVICES) {
      for (String city : CITIES) {
        String name = NAMES.get(nameIndex++ % NAMES.size());
        int experience = randInt(1, 15);
        String slug = name.toLowerCase().replaceAll("\\s+", ".") + "." + s.type().toLowerCase().replaceAll("\\s+", "");

        User u = new User();
        u.setName(name);
        u.setEmail(slug + DEMO_DOMAIN);
        u.setPasswordHash(hash);
        u.setRole("provider");
        u.setPhone("+91 98" + randInt(10000000, 99999999));
        u = users.save(u);

        Provider p = new Provider();
        p.setUserId(u.getId());
        p.setServiceType(s.type());
        p.setBio(experience + "+ years of experience in " + s.type().toLowerCase() + ". Specializing in " + s.skill()
            + ". Reliable, punctual, and background-checked.");
        p.setPricePerHour(randInt(s.minPrice(), s.maxPrice()));
        p.setLocation(city);
        p.setExperienceYears(experience);
        p.setAvgRating(Math.round((3.6 + random.nextDouble() * 1.4) * 10) / 10.0);
        p.setRatingCount(randInt(4, 120));
        p.setVerificationType("independent");
        p.setVerificationStatus("approved");
        p.setVerifiedAt(LocalDateTime.now(ZoneOffset.UTC));
        providers.save(p);
        count++;
      }
    }
    log.info("Seeded {} demo providers (6 per category). Demo password: password123", count);
  }
}
