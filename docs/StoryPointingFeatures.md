### Behavior-Driven Development (BDD) Story Pointing
In a Behavior-Driven Development (BDD) model, story points for a Feature are calculated by summing the points of each Scenario within the Feature. This ensures effort estimates are based on concrete behaviors, not abstract guesses.

### How Story Points are Assigned
#### 1. Scenarios
* Each Scenario within a Feature represents a specific use case and is assigned to a story point value based on the complexity and effort required.

#### 2. Dev and QA Effort
* At the Scenario level, points are split between:

* Dev – effort to implement the behavior

* QE – effort to verify and automate testing

#### 3. Roll-Up
* Scenario totals are summed to calculate the Feature’s story point value. This reflects the true cumulative effort required for implementation and validation.

### Example:
#### Feature: Add User
- Scenario: Add a new user
Points: 8 (5 for Dev, 3 for QE)
- Scenario: Add a user with the same name as an existing user
Points: 5 (2 for Dev, 3 for QE)

- Scenario: Add a user that is already in the system
Points: 3 (1 for Dev, 2 for QE)

- Scenario: Ad a user without filling in required fields
Points: 4 (2 for Dev, 1 for QE)

### Roll-Up Summary
- Total Feature Points = 19
- This approach makes DEV and QE efforts transparent, while still producing a clear Feature-level story point total.
-It also scales naturally; Features with more Scenarios will have more points, and those with complex Scenarios will roll up higher totals.

![alt text](images/StoryPointBDD.png)




